from http import HTTPStatus
from io import BytesIO

from django.contrib.postgres.aggregates import ArrayAgg
from django.core.cache import cache
from django.db.models import OuterRef, Subquery, Value
from django.http import FileResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
    extend_schema_view,
    inline_serializer,
)
from rest_framework import permissions, serializers, viewsets
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.generics import ListAPIView, RetrieveAPIView, get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import GenericViewSet

from climate.filters import ClimateProjectionFilterSet, CountyAnalogueFilterSet, ImpactIndicatorFilterSet
from climate.flood import flood_region, flood_regions
from climate.models import ClimateProjection, County, CountyAnalogue, DataSource, ImpactIndicator, SeaLevelProjection
from climate.report import build_report_pdf
from climate.serializers import (
    ClimateProjectionSerializer,
    CountyAnalogueSerializer,
    CountyDetailSerializer,
    FloodDetailSerializer,
    ImpactIndicatorSerializer,
    MapSerializer,
    SeaLevelSeriesSerializer,
)
from common.cache import ClimateCacheKey
from common.enums import Scenario, Season, Variable
from common.serializers import CountySerializer
from common.utils import validate_choice

# Create your views here.


@extend_schema_view(
    list=extend_schema(
        summary='List of counties',
        description='The 26 counties of Ireland, sorted by name.',
    ),
    retrieve=extend_schema(
        summary='One county',
        description='One county with its present-day summary (baseline 1976-2005, annual).',
        responses={
            HTTPStatus.OK: CountyDetailSerializer,
            HTTPStatus.NOT_FOUND: OpenApiResponse(description='Unknown county.'),
        },
    ),
)
class CountyViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = County.objects.order_by('name')
    lookup_field = 'slug'

    def get_serializer_class(self):
        return CountyDetailSerializer if self.action == 'retrieve' else CountySerializer


class HealthView(APIView):
    @extend_schema(
        summary='Health check',
        description='Answers {"status": "ok"} while the API is running.',
        responses={HTTPStatus.OK: inline_serializer('Health', {'status': serializers.CharField()})},
    )
    def get(self, request):
        return Response({'status': 'ok'})


class MetaView(APIView):
    @extend_schema(
        summary='Filter options',
        responses={HTTPStatus.OK: OpenApiTypes.OBJECT},
        description=(
            'Filter options read from the database: variables, scenarios, periods, seasons, '
            'sea level years and data sources.'
        ),
    )
    def get(self, request):
        ck = ClimateCacheKey()
        meta_ck = ck.meta()

        data = cache.get(meta_ck)
        if data:
            return Response(data, status=HTTPStatus.OK)

        group_ck = ck.groups()
        groups = cache.get_or_set(group_ck, lambda: ClimateProjection.objects.aggregate_groups(), ck.TIMEOUT)

        sea_level = SeaLevelProjection.objects.aggregate(
            years=ArrayAgg('year', distinct=True, order_by='year', default=Value([])),
        )

        data = {
            **groups,
            'sea_level_years': sea_level['years'],
            'sources': list(
                DataSource.objects.order_by('code').values(
                    'code', 'name', 'organisation', 'baseline_period', 'licence', 'url'
                )
            ),
        }
        cache.set(meta_ck, data, ck.TIMEOUT)
        return Response(data, status=HTTPStatus.OK)


@extend_schema(
    summary='Sea-level rise of a county',
    description=(
        'Projected sea-level rise every 10 years to 2100, one series per scenario. '
        'Inland counties have no coastline and an empty series.'
    ),
    responses={
        HTTPStatus.OK: SeaLevelSeriesSerializer,
        HTTPStatus.NOT_FOUND: OpenApiResponse(description='Unknown county.'),
    },
)
class SeaLevelView(RetrieveAPIView):
    queryset = County.objects.prefetch_related('sealevelprojections__data_source')
    serializer_class = SeaLevelSeriesSerializer
    lookup_field = 'slug'


@extend_schema(
    summary='Climate projections',
    description=(
        'Flat rows, one per county, variable, scenario, period and season, with the baseline value '
        'and the change from it. Filter by county, variable, scenario, period and season.'
    ),
)
class ClimateProjectionListView(ListAPIView):
    queryset = ClimateProjection.objects.select_related('county', 'data_source')
    serializer_class = ClimateProjectionSerializer
    filterset_class = ClimateProjectionFilterSet

    def get_queryset(self):
        return ClimateProjection.objects.with_baseline_value().select_related('county', 'data_source')


@extend_schema(
    summary='Map values for all counties',
    description=(
        'One value for each county for the chosen variable, scenario, period and season, '
        'with the unit and the min and max for the map legend. All four parameters are required.'
    ),
    parameters=[
        OpenApiParameter('variable', str, required=True, enum=Variable.values),
        OpenApiParameter('scenario', str, required=True, enum=Scenario.values),
        OpenApiParameter('period', str, required=True, description='Period, e.g. 2021-2050'),
        OpenApiParameter('season', str, required=True, enum=Season.values),
    ],
    responses={
        HTTPStatus.OK: MapSerializer,
        HTTPStatus.BAD_REQUEST: OpenApiResponse(
            description='A parameter is missing or invalid; lists the allowed values.'
        ),
    },
)
class MapView(ListAPIView):
    queryset = ClimateProjection.objects.select_related('county')
    serializer_class = MapSerializer

    def get(self, request, *args, **kwargs):
        ck = ClimateCacheKey()

        variable = request.GET.get('variable')
        scenario = request.GET.get('scenario')
        season = request.GET.get('season')
        period = request.GET.get('period')

        proj_ck = ClimateCacheKey.map(variable, scenario, season, period)

        data = cache.get(proj_ck)
        if data:
            return Response(data, status=HTTPStatus.OK)

        errors = {}
        group_ck = ck.groups()
        groups = cache.get_or_set(group_ck, lambda: ClimateProjection.objects.aggregate_groups(), ck.TIMEOUT)

        validate_choice('variable', variable, groups['variables'], errors)
        validate_choice('scenario', scenario, groups['scenarios'], errors)
        validate_choice('season', season, groups['seasons'], errors)
        validate_choice('period', period, groups['periods'], errors)

        if errors:
            return Response(data=errors, status=HTTPStatus.BAD_REQUEST)

        queryset = self.get_queryset()
        values = [county.value for county in queryset]
        payload = {
            'variable': variable,
            'scenario': scenario,
            'season': season,
            'period': period,
            'unit': queryset[0].unit if queryset else None,
            'min': min(values, default=None),
            'max': max(values, default=None),
            'results': queryset,
        }
        data = self.get_serializer(payload).data
        cache.set(proj_ck, data, ClimateCacheKey.TIMEOUT)

        return Response(data, status=HTTPStatus.OK)

    def get_queryset(self):
        variable = self.request.GET.get('variable')
        scenario = self.request.GET.get('scenario')
        season = self.request.GET.get('season')
        period = self.request.GET.get('period')

        return (
            super()
            .get_queryset()
            .filter(variable=variable, scenario=scenario, season=season, period=period)
            .only('value', 'unit', 'county__name', 'county__slug', 'county__has_coastline')
            .order_by('county__name')
        )


@extend_schema(
    summary='Climate impact indicators of a county',
    description=(
        'Everyday indicators (frost days, summer days, heating degree days, growing season length), '
        'one row per indicator, scenario and period, including the baseline, with the change from it.'
    ),
    responses={
        HTTPStatus.OK: ImpactIndicatorSerializer(many=True),
        HTTPStatus.NOT_FOUND: OpenApiResponse(description='Unknown county.'),
    },
)
class ImpactIndicatorListView(ListAPIView):
    serializer_class = ImpactIndicatorSerializer
    filterset_class = ImpactIndicatorFilterSet

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return ImpactIndicator.objects.none()

        county = get_object_or_404(County, slug=self.kwargs['slug'])
        baseline = ImpactIndicator.objects.filter(
            county=OuterRef('county'),
            indicator=OuterRef('indicator'),
            scenario=Scenario.BASELINE,
        ).values('value')[:1]
        return (
            ImpactIndicator.objects.filter(county=county)
            .select_related('county', 'data_source')
            .annotate(baseline_value=Subquery(baseline))
            .order_by('indicator', 'scenario', 'period')
        )


@extend_schema(
    summary='Climate analogues of a county',
    description=(
        "The 3 European cities whose present climate (WorldClim 2.1, 1970-2000) is closest to the county's "
        'projected climate for one scenario and period, ordered by rank (1 = closest). CCD-358.'
    ),
    responses={
        HTTPStatus.OK: CountyAnalogueSerializer(many=True),
        HTTPStatus.BAD_REQUEST: OpenApiResponse(
            description='scenario or period missing or invalid (baseline is not valid)'
        ),
        HTTPStatus.NOT_FOUND: OpenApiResponse(description='Unknown county'),
    },
)
class CountyAnalogueListView(ListAPIView):
    serializer_class = CountyAnalogueSerializer
    filterset_class = CountyAnalogueFilterSet

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return CountyAnalogue.objects.none()

        county = get_object_or_404(County, slug=self.kwargs['slug'])
        return (
            CountyAnalogue.objects.filter(county=county).select_related('county', 'city__data_source').order_by('rank')
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        translate = DataSource.objects.filter(code='translate').first()
        context['change_baseline_period'] = translate.baseline_period if translate else None
        return context


class FloodViewSet(GenericViewSet):
    queryset = County.objects.order_by('name')
    lookup_field = 'slug'

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return FloodDetailSerializer
        return CountySerializer

    def get_serializer_context(self):
        return {**super().get_serializer_context(), 'slug': self.kwargs.get('slug', '').lower()}

    @extend_schema(
        summary='Counties with a flood map',
        responses={HTTPStatus.OK: CountySerializer(many=True)},
        description='Coastal counties that have a flood map, sorted by name.',
    )
    def list(self, request):
        counties = self.get_queryset().filter(slug__in=flood_regions())
        return Response(self.get_serializer(counties, many=True).data)

    @extend_schema(
        summary='Flood map of a county',
        parameters=[OpenApiParameter('slug', str, OpenApiParameter.PATH, description='County slug, e.g. cork')],
        responses={
            HTTPStatus.OK: FloodDetailSerializer,
            HTTPStatus.NOT_FOUND: OpenApiResponse(description='There is no flood map for this county.'),
        },
        description=(
            'Flood map of one coastal county: the map bounds and one transparent PNG layer per sea level, '
            'from 0 to 2 m in 0.1 m steps, with the flooded area.'
        ),
    )
    def retrieve(self, request, slug=None):
        data = flood_region(slug.lower())
        if data is None:
            raise NotFound('There is no flood map for this county.')
        return Response(self.get_serializer(data).data)


class CountyReportView(RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    queryset = County.objects.all()
    lookup_field = 'slug'

    @extend_schema(
        summary='PDF report of a county',
        parameters=[
            OpenApiParameter(
                'scenario',
                enum=[s.value for s in Scenario if s != Scenario.BASELINE],
                default=Scenario.RCP45,
                description='Emissions scenario of the report.',
            ),
        ],
        responses={
            (HTTPStatus.OK, 'application/pdf'): OpenApiResponse(
                OpenApiTypes.BINARY, description='The county report as a PDF file, downloaded as an attachment.'
            ),
            HTTPStatus.BAD_REQUEST: OpenApiResponse(description='Unknown scenario, or the baseline.'),
            HTTPStatus.FORBIDDEN: OpenApiResponse(description='Not signed in.'),
            HTTPStatus.NOT_FOUND: OpenApiResponse(description='Unknown county.'),
        },
        description=(
            'One-page PDF report of a county: temperature and precipitation for the chosen scenario, '
            'sea-level rise for coastal counties, and the data sources.'
        ),
    )
    def get(self, request, *args, **kwargs):
        county = self.get_object()
        scenario = request.query_params.get('scenario', Scenario.RCP45)
        if scenario not in Scenario.values:
            raise ValidationError({'scenario': [f'Unknown scenario: {scenario}.']})
        if scenario == Scenario.BASELINE:
            raise ValidationError({'scenario': ['Baseline is not available for reports.']})
        pdf = build_report_pdf(county, scenario)
        return FileResponse(BytesIO(pdf), as_attachment=True, filename=f'{county.slug}-climate-report.pdf')
