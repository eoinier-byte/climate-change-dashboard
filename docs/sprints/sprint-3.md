# Sprint 3: Knowledge extraction and launch polish

**Dates:** 21 Nov – 30 Nov 2026 (extended from 28 Nov) · **Jira sprint:** CCD Sprint 3

## Sprint goal
Knowledge Extraction: a full working Climate Futures Dashboard on a live public URL, where the AI climate
assistant, climate analogues and flood page turn the projections into plain-language answers.

## Sprint extension
Originally due to end **28 Nov 2026, 12:00**. Extended by one day to **30 Nov 2026, 12:00** because the
frontend redesign (CCD-455) went through two extra review rounds with Taras after the original scope was
cut — nav/mobile fixes, a full Home/Compare page rebuild, and a final batch across County/Flooding/About/Auth
pages — plus three small post-merge fixes (CCD-460) and review of a teammate's separate PDF-report PR
(CCD-461). All of that needed to land and be verified (full test suite + manual mobile check) before the
sprint's Knowledge Extraction goal could be called done, which ran past the original end date.

## Committed stories
21 stories, 102 points (after CCD-294 was re-estimated from 1 to 8 points at planning), within the
103-point commitment limit (velocity 129 from Sprint 2, minus a 20% buffer).

| Person | Stories | Points |
|---|---|---|
| Eoin Ryan (PO) | CCD-246 Deploy Application, CCD-273 CI/CD Pipeline, CCD-169 Flood Page (/sea-level), CCD-371 AI Assistant Chat Panel, CCD-372 Methodology Page (/about), CCD-373 Climate Analogue Block on County Dashboard, CCD-232 End-to-End Tests (Playwright), CCD-260 Project Closure and Final Review | 39 |
| Ronel Mombo | CCD-374 Warming Stripes and Sharing, CCD-183 Compare Page (/compare), CCD-299 Build User Authentication Pages, CCD-297 Climate Report Generation Interface, CCD-411 Favourite Counties | 19 |
| Taras Ivanysenko | CCD-347 AI Climate Assistant API, CCD-294 Develop User Authentication API, CCD-360 Flood Map Data Endpoint, CCD-295 County Climate Report (PDF Download), CCD-197 AI Climate Commentary | 27 |
| Artur Romanov | CCD-354 Climate Analogues API, CCD-296 Implement User Database Security, CCD-253 Technical Documentation | 17 |

Dropped from scope at planning: CCD-211 Eircode Location Lookup (Stretch Goal), 5 points, by group decision —
the map and county dashboard already show the whole county.

## Carried over from the original Sprint 3 (closed 28 Nov)

When Sprint 3 was first expected to close on 28 Nov, five pieces of leftover scope from earlier closed
tickets (CCD-311, CCD-312, CCD-313, CCD-256, CCD-259) were split out by Artur into fresh tickets rather than
left half-done. Since the sprint was then extended to 30 Nov instead of closing, these were pulled into the
(still open) Sprint 3 rather than waiting for a Sprint 4:

| Ticket | Summary | Points | Owner |
|---|---|---|---|
| CCD-449 | Production security settings in `settings.py` | 2 | Taras |
| CCD-450 | Add `check --deploy` to CI (depends on CCD-449) | 1 | Eoin |
| CCD-451 | Least-privilege DB access (local compose + prod follow-ups) | 5 | Eoin |
| CCD-452 | Complete API docs + re-export OpenAPI | 3 | Taras |
| CCD-453 | Non-author read-through of each doc | 3 | Eoin |

CCD-454 ("AI Climate Commentary (interface)") was also created in this batch but closed as a duplicate —
its scope (CCD-285, showing the commentary on the county page) was already done.

All five carried-over tickets are now Done and merged (14 points delivered beyond the original 102-point
commitment).

## Capacity
| Person | Hours available | Usable hours (×0.8) | Subtask hours assigned |
|---|---|---|---|
| Eoin | +2h/day increase agreed 21 Nov | 28.8 h | 27.5 h |
| Taras | +1h/day increase agreed 21 Nov | 24.0 h | 23.5 h |
| Ronel | unchanged | 14.4 h | 13.0 h |
| Artur | +1h/day increase agreed 21 Nov | 12.8 h | 12.5 h |

Commitment was increased mid-planning (21 Nov) because subtask hours were originally ~16h over the usable
hours — the team agreed to more time rather than cutting scope.

## Review (end of sprint)
- Done: all 21 committed stories bar one (CCD-260), plus all 5 carried-over tickets (CCD-449–453). See the
  Confluence Sprint 3 Review Report for the full story-by-story breakdown.
- Not done / carried over: CCD-260 Project Closure and Final Review (8 points) — not dropped, this is the
  closure work itself, due with the report and presentation by 6 Dec.
- Velocity (points completed): 94 of 102 committed points, plus 14 points of carried-over work completed
  beyond commitment — 108 points delivered in total.

## Retrospective
See the Confluence Sprint 3 Retrospective Report — held with the team, not yet filled in as of this edit.
- Went well:
- To improve:
- Actions: