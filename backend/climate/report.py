from datetime import date
from decimal import Decimal
from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

from django.conf import settings
from django.db.models import Q
from reportlab.graphics.shapes import Drawing, Rect
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import KeepTogether, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from climate.models import DataSource
from climate.serializers import ClimateSeriesSerializer, SeaLevelSeriesSerializer
from common.enums import Scenario, Season, Unit, Variable

FONT_DIR = Path(__file__).resolve().parent / 'fonts'
FONTS = {
    'Inter': 'Inter-Regular.ttf',
    'Inter-SemiBold': 'Inter-SemiBold.ttf',
    'SpaceGrotesk': 'SpaceGrotesk-SemiBold.ttf',
    'JetBrainsMono': 'JetBrainsMono-Medium.ttf',
}
for font_name, file_name in FONTS.items():
    pdfmetrics.registerFont(TTFont(font_name, FONT_DIR / file_name))
pdfmetrics.registerFontFamily(
    'Inter', normal='Inter', bold='Inter-SemiBold', italic='Inter', boldItalic='Inter-SemiBold'
)

SURFACE = colors.HexColor('#F4F7F8')
RAISED = colors.HexColor('#E9EFF1')
LINE = colors.HexColor('#D6DFE2')
TEXT_HEX = '#0E1B20'
TEXT = colors.HexColor(TEXT_HEX)
BODY_TEXT = colors.HexColor('#2E3F45')
FAINT_HEX = '#5B6F75'
FAINT = colors.HexColor(FAINT_HEX)
ACCENT_HEX = '#1D6F96'
HEADER = colors.HexColor('#0A1216')
HEADER_TILE = colors.HexColor('#0F1A1F')
HEADER_LINE = colors.HexColor('#2B4550')
HEADER_TEXT = colors.HexColor('#E7EFF1')
HEADER_FAINT = colors.HexColor('#7B9299')

SCENARIO_COLORS = {Scenario.RCP26: '#1C7650', Scenario.RCP45: '#995A08', Scenario.RCP85: '#BF3535'}
SCENARIO_NAMES = {
    Scenario.RCP26: 'low emissions future',
    Scenario.RCP45: 'medium emissions future',
    Scenario.RCP85: 'high emissions future',
}
LOGO_WAVES = ((11.5, '#8FD0F0'), (16.5, '#F2B14C'), (21.5, '#FF7A6E'))

PAGE_WIDTH, PAGE_HEIGHT = A4
MARGIN = 18 * mm
CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN
HEADER_HEIGHT = 22 * mm
FOOTER_HEIGHT = 13 * mm

TITLE = ParagraphStyle(
    'ReportTitle', fontName='SpaceGrotesk', fontSize=27, leading=31, textColor=TEXT, alignment=TA_LEFT
)
HEADING = ParagraphStyle(
    'ReportHeading',
    fontName='SpaceGrotesk',
    fontSize=14,
    leading=18,
    textColor=TEXT,
    spaceBefore=4.5 * mm,
    spaceAfter=3 * mm,
)
BODY = ParagraphStyle('ReportBody', fontName='Inter', fontSize=9.5, leading=14, textColor=BODY_TEXT)
SMALL = ParagraphStyle('ReportSmall', fontName='Inter', fontSize=8, leading=11, textColor=FAINT)
LABEL = ParagraphStyle('ReportLabel', fontName='JetBrainsMono', fontSize=7.5, leading=10, textColor=FAINT)
VALUE = ParagraphStyle('ReportValue', fontName='SpaceGrotesk', fontSize=20, leading=24, textColor=TEXT)
CELL = ParagraphStyle('ReportCell', fontName='JetBrainsMono', fontSize=9.5, leading=13, textColor=TEXT)
CENTERED_CELL = ParagraphStyle('ReportCenteredCell', parent=CELL, fontSize=8.5, alignment=TA_CENTER)
CENTERED_LABEL = ParagraphStyle('ReportCenteredLabel', parent=LABEL, alignment=TA_CENTER)

TABLE_STYLE = TableStyle(
    [
        ('BACKGROUND', (0, 0), (-1, -1), SURFACE),
        ('BACKGROUND', (0, 0), (-1, 0), RAISED),
        ('BOX', (0, 0), (-1, -1), 0.6, LINE),
        ('LINEBELOW', (0, 0), (-1, -2), 0.6, LINE),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 3 * mm),
        ('RIGHTPADDING', (0, 0), (-1, -1), 3 * mm),
        ('TOPPADDING', (0, 0), (-1, -1), 2 * mm),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2 * mm),
    ]
)
CARD_STYLE = TableStyle(
    [
        ('BACKGROUND', (0, 0), (-1, -1), SURFACE),
        ('BOX', (0, 0), (-1, -1), 0.6, LINE),
        ('LINEAFTER', (0, 0), (-2, -1), 0.6, LINE),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 4 * mm),
        ('RIGHTPADDING', (0, 0), (-1, -1), 4 * mm),
        ('TOPPADDING', (0, 0), (-1, -1), 3 * mm),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3 * mm),
    ]
)


def dashboard_link(county) -> str:
    return f'{settings.DOMAIN_NAME.rstrip("/")}/county/{county.slug}'


def link(url: str) -> str:
    return f'<link href="{escape(url)}" color="{ACCENT_HEX}">{escape(url)}</link>'


def years(period: str) -> str:
    return period.replace('-', '–')


def amount(value, variable: str, unit: str) -> str:
    digits = 1 if variable == Variable.TEMPERATURE else 0
    return f'{Decimal(value):,.{digits}f} {unit}'


def change(value, unit: str) -> str:
    number = f'{Decimal(str(value)):+.1f}'
    return f'{number}{unit}' if unit == '%' else f'{number} {unit}'


def no_data(count: int) -> list:
    return [Paragraph('No data', SMALL)] * count


def key_figures(climate: dict, sea_level: dict | None, scenario: str) -> Table:
    color = SCENARIO_COLORS[scenario]
    cards = []
    for variable, data in climate.items():
        series = data['scenarios'].get(scenario)
        period = years(data['periods'][-1]) if data['periods'] else ''
        heading = Paragraph(f'{variable.label.upper()} · {period}', LABEL)
        if data['baseline'] is None or not series:
            cards.append([heading, Paragraph('No data', SMALL)])
            continue
        cards.append(
            [
                heading,
                Paragraph(amount(series['values'][-1], variable, data['unit']), VALUE),
                Paragraph(
                    f'<font color="{color}">{change(series["change"][-1], data["change_unit"])}</font>'
                    f' vs {years(data["baseline_period"])}',
                    CELL,
                ),
            ]
        )
    series = sea_level['series'].get(scenario) if sea_level else None
    if series:
        unit = Unit(sea_level['unit']).label
        cards.append(
            [
                Paragraph(f'SEA LEVEL · {sea_level["years"][-1]}', LABEL),
                Paragraph(f'{Decimal(series["values"][-1]):+.0f} {unit}', VALUE),
                Paragraph(f'vs {years(sea_level["baseline_period"])}', CELL),
            ]
        )
    table = Table([cards], colWidths=[CONTENT_WIDTH / len(cards)] * len(cards), hAlign='LEFT')
    table.setStyle(CARD_STYLE)
    return table


def projections_table(climate: dict, scenario: str) -> Table:
    color = SCENARIO_COLORS[scenario]
    reference = next(iter(climate.values()))
    periods = list(reference['periods'])
    baseline_period = reference['baseline_period']

    header = [Paragraph('', LABEL)]
    for period in periods:
        label = f'{Scenario.BASELINE.label}<br/>' if period == baseline_period else ''
        header.append(Paragraph(f'{label}{years(period)}', LABEL))
    rows = [header]

    for variable, data in climate.items():
        cells = [Paragraph(f'<b>{variable.label}</b><br/><font color="{FAINT_HEX}">{Season.ANNUAL.label}</font>', BODY)]
        series = data['scenarios'].get(scenario)
        if data['baseline'] is None or not series:
            rows.append(cells + no_data(len(periods)))
            continue
        for index, period in enumerate(data['periods']):
            text = amount(series['values'][index], variable, data['unit'])
            if period != baseline_period:
                text += f'<br/><font color="{color}">{change(series["change"][index], data["change_unit"])}</font>'
            cells.append(Paragraph(text, CELL))
        rows.append(cells)

    first = 40 * mm
    rest = (CONTENT_WIDTH - first) / max(len(periods), 1)
    table = Table(rows, colWidths=[first] + [rest] * len(periods), hAlign='LEFT')
    table.setStyle(TABLE_STYLE)
    return table


def sea_level_bar(value: Decimal, top: Decimal, width: float, color: str) -> Drawing:
    height = 20 * mm
    bar = width * 0.46
    bar_height = float(max(value, Decimal(0)) / top) * height
    drawing = Drawing(width, height)
    drawing.add(
        Rect((width - bar) / 2, 0, bar, bar_height, rx=1.5, ry=1.5, fillColor=colors.HexColor(color), strokeColor=None)
    )
    return drawing


def sea_level_section(county, sea_level: dict | None, scenario: str) -> list:
    flowables = [Paragraph('Sea level', HEADING)]
    if sea_level is None:
        text = f'County {escape(county.name)} has no coastline, so sea-level rise does not apply.'
        return flowables + [Paragraph(text, BODY)]

    series = sea_level['series'].get(scenario)
    if not series:
        return flowables + [Paragraph('There are no sea-level projections for this county yet.', BODY)]

    color = SCENARIO_COLORS[scenario]
    unit = Unit(sea_level['unit']).label
    values = [Decimal(value) for value in series['values']]
    top = max(max(values), Decimal(1))
    width = CONTENT_WIDTH / len(values)
    bars = [sea_level_bar(value, top, width, color) for value in values]
    labels = [Paragraph(f'<font color="{color}">{value:+.0f} {unit}</font>', CENTERED_CELL) for value in values]
    header = [Paragraph(f'{year}', CENTERED_LABEL) for year in sea_level['years']]
    table = Table([bars, labels, header], colWidths=[width] * len(values), hAlign='LEFT')
    table.setStyle(
        TableStyle(
            [
                ('VALIGN', (0, 0), (-1, 0), 'BOTTOM'),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('LINEBELOW', (0, 0), (-1, 0), 0.6, LINE),
                ('LEFTPADDING', (0, 0), (-1, -1), 0),
                ('RIGHTPADDING', (0, 0), (-1, -1), 0),
                ('TOPPADDING', (0, 0), (-1, -1), 1.5 * mm),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
            ]
        )
    )
    note = f'Rise in mean sea level compared with the {years(sea_level["baseline_period"])} average.'
    return flowables + [table, Spacer(0, 2.5 * mm), Paragraph(note, SMALL)]


def sources_section(climate: dict, sea_level: dict | None, scenario: str) -> list:
    names = {data['source'] for data in climate.values() if data['source']}
    codes = set()
    if sea_level and scenario in sea_level['series']:
        codes.add(sea_level['series'][scenario]['source'])

    cards = []
    for source in DataSource.objects.filter(Q(name__in=names) | Q(code__in=codes)).order_by('code'):
        lines = [
            f'<font name="Inter-SemiBold" color="{TEXT_HEX}">{escape(source.name)}</font>',
            escape(source.organisation),
            escape(source.attribution),
        ]
        if source.licence:
            lines.append(f'Licence: {escape(source.licence)}')
        lines.append(link(source.url))
        cards.append(Paragraph('<br/>'.join(line for line in lines if line), SMALL))
    if not cards:
        return []
    columns = 2
    rows = [cards[start : start + columns] for start in range(0, len(cards), columns)]
    rows[-1] += [''] * (columns - len(rows[-1]))
    table = Table(rows, colWidths=[CONTENT_WIDTH / columns] * columns, hAlign='LEFT')
    table.setStyle(
        TableStyle(
            [
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ('LEFTPADDING', (0, 0), (-1, -1), 0),
                ('RIGHTPADDING', (0, 0), (-1, -1), 6 * mm),
                ('TOPPADDING', (0, 0), (-1, -1), 0),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3 * mm),
            ]
        )
    )
    return [KeepTogether([Paragraph('Data sources', HEADING), table])]


def about_section(scenario: str, baseline_period: str) -> KeepTogether:
    text = (
        'These are projections from climate models, not forecasts. Each number is an average over 30 years '
        f'for one possible future, the {SCENARIO_NAMES[scenario]}, compared with {years(baseline_period)}. '
        f'The change in {Variable.PRECIPITATION.label.lower()} is shown in per cent.'
    )
    if scenario == Scenario.RCP85:
        text += f' The {SCENARIO_NAMES[scenario]} is not certain to happen.'
    box = Table([[Paragraph(text, BODY)]], colWidths=[CONTENT_WIDTH], hAlign='LEFT')
    box.setStyle(
        TableStyle(
            [
                ('BACKGROUND', (0, 0), (-1, -1), RAISED),
                ('LINEBEFORE', (0, 0), (0, -1), 2, colors.HexColor(ACCENT_HEX)),
                ('LEFTPADDING', (0, 0), (-1, -1), 5 * mm),
                ('RIGHTPADDING', (0, 0), (-1, -1), 5 * mm),
                ('TOPPADDING', (0, 0), (-1, -1), 3.5 * mm),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3.5 * mm),
            ]
        )
    )
    return KeepTogether([Paragraph('About these numbers', HEADING), box])


def draw_logo(canvas, x: float, y: float, size: float):
    scale = size / 32
    canvas.setFillColor(HEADER_TILE)
    canvas.setStrokeColor(HEADER_LINE)
    canvas.setLineWidth(0.8)
    canvas.roundRect(x, y, size, size, 9 * scale, stroke=1, fill=1)
    canvas.setLineCap(1)
    canvas.setLineWidth(2.2 * scale)

    def point(px, py):
        return x + px * scale, y + (32 - py) * scale

    for wave_y, hex_color in LOGO_WAVES:
        path = canvas.beginPath()
        path.moveTo(*point(6, wave_y))
        path.curveTo(*point(9.2, wave_y - 2.6), *point(12.4, wave_y + 2.6), *point(15.6, wave_y))
        path.curveTo(*point(18.8, wave_y - 2.6), *point(22, wave_y - 2.6), *point(26, wave_y))
        canvas.setStrokeColor(colors.HexColor(hex_color))
        canvas.drawPath(path, stroke=1, fill=0)


def draw_page(county):
    def draw(canvas, doc):
        canvas.saveState()
        canvas.setFillColor(HEADER)
        canvas.rect(0, PAGE_HEIGHT - HEADER_HEIGHT, PAGE_WIDTH, HEADER_HEIGHT, stroke=0, fill=1)
        canvas.setLineWidth(0.6)

        logo = 10 * mm
        middle = PAGE_HEIGHT - HEADER_HEIGHT / 2
        draw_logo(canvas, MARGIN, middle - logo / 2, logo)
        canvas.setFillColor(HEADER_FAINT)
        canvas.setFont('JetBrainsMono', 6.5)
        canvas.drawString(MARGIN + logo + 3.5 * mm, middle + 1.2 * mm, 'IRELAND', charSpace=1.2)
        canvas.setFillColor(HEADER_TEXT)
        canvas.setFont('SpaceGrotesk', 12.5)
        canvas.drawString(MARGIN + logo + 3.5 * mm, middle - 3.4 * mm, 'Climate Futures')
        canvas.setFillColor(HEADER_FAINT)
        canvas.setFont('JetBrainsMono', 7)
        canvas.drawRightString(PAGE_WIDTH - MARGIN, middle - 1 * mm, 'COUNTY CLIMATE REPORT', charSpace=1)

        canvas.setStrokeColor(LINE)
        canvas.line(MARGIN, FOOTER_HEIGHT, PAGE_WIDTH - MARGIN, FOOTER_HEIGHT)
        canvas.setFillColor(FAINT)
        canvas.setFont('JetBrainsMono', 7)
        canvas.drawString(MARGIN, FOOTER_HEIGHT - 5 * mm, dashboard_link(county))
        canvas.drawRightString(PAGE_WIDTH - MARGIN, FOOTER_HEIGHT - 5 * mm, f'Page {doc.page}')
        canvas.restoreState()

    return draw


def build_report_pdf(county, scenario: str) -> bytes:
    scenario = Scenario(scenario)
    climate = {
        variable: ClimateSeriesSerializer(county, context={'variable': variable, 'season': Season.ANNUAL}).data
        for variable in Variable
    }
    sea_level = SeaLevelSeriesSerializer(county).data if county.has_coastline else None
    baseline_period = next(iter(climate.values()))['baseline_period'] or ''
    color = SCENARIO_COLORS[scenario]

    story = [
        Paragraph(f'County {escape(county.name)}', TITLE),
        Spacer(0, 1.5 * mm),
        Paragraph(f'<font color="{color}"><b>{scenario.label}</b></font>, the {SCENARIO_NAMES[scenario]}', BODY),
        Paragraph(
            f'Generated on {date.today():%d %B %Y}. See every scenario and season on the dashboard: '
            f'{link(dashboard_link(county))}',
            SMALL,
        ),
        Spacer(0, 4.5 * mm),
        key_figures(climate, sea_level, scenario),
        Paragraph(f'{Variable.TEMPERATURE.label} and {Variable.PRECIPITATION.label.lower()}', HEADING),
        projections_table(climate, scenario),
        Spacer(0, 2 * mm),
        Paragraph(f'Coloured numbers are the change from {years(baseline_period)} under the chosen future.', SMALL),
        *sea_level_section(county, sea_level, scenario),
        about_section(scenario, baseline_period),
        *sources_section(climate, sea_level, scenario),
    ]

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=MARGIN,
        rightMargin=MARGIN,
        topMargin=HEADER_HEIGHT + 8 * mm,
        bottomMargin=FOOTER_HEIGHT + 8 * mm,
        title=f'{settings.SITE_NAME}: County {county.name} climate report',
        author=settings.SITE_NAME,
    )
    page = draw_page(county)
    doc.build(story, onFirstPage=page, onLaterPages=page)
    return buffer.getvalue()
