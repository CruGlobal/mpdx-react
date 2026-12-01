# Credit OpenStreetMap on the contacts map

Date: 2026-12-01
Ticket: [MPDX-10422](https://jira.cru.org/browse/MPDX-10422)
Branch: `MPDX-10422`

## Why

MPDX-9988 moved contact coordinates from Google's geocoder to OpenCage. OpenCage's
results come from OpenStreetMap (OSM) data under the Open Database License (ODbL).
The contacts map plots those coordinates as pins, and the app credits OSM nowhere.

What the terms ask for (read on 2026-12-01):

- OpenCage does not need a credit for itself. Its FAQ
  (https://opencagedata.com/faq): "There is no need to attribute us, it's not our
  data."
- OpenCage's terms (https://opencagedata.com/terms, "Data licenses") make us obey
  the data licenses, "most specifically OpenStreetMap's ODbL license". Its FAQ gives
  the wording: "Geodata copyright OpenStreetMap contributors", "in the language of
  your service".
- OSMF's attribution guidelines
  (https://osmfoundation.org/wiki/Licence/Attribution_Guidelines): apps that use an
  OSM-based geocoder "must credit OpenStreetMap". On a browsable map the credit goes
  "in a corner of the map", must not need a click or hover to see, and the word
  OpenStreetMap may link to openstreetmap.org/copyright, which also covers "make it
  clear that the data is available under the Open Database License". "© OpenStreetMap
  contributors" is an accepted form.

## In scope

- The contacts map (`src/components/Contacts/ContactsMap`), the only map in the app.
- One credit line: "Geodata © OpenStreetMap contributors". "OpenStreetMap
  contributors" is a link to https://www.openstreetmap.org/copyright that opens in a
  new tab. "Geodata" says the credit is for the pin locations, since the map itself is
  Google's.
- The line goes through `t()` like all other text.

## Out of scope

- A credit for OpenCage. Not required (see Why). Easy to add later if wanted.
- An About or credits page.
- Any API change.

## Layout rules

- The credit sits in the bottom-left corner of the map, on its own line just above
  the Google logo, at every width. It is added as a Google Maps control at the
  left-bottom position (`ControlPosition.LEFT_BOTTOM`), so Google lays it out above
  its logo.
- Changed on 2026-12-01, after the spec was approved: the spec first put the credit in
  Google's credit row at the bottom-right. Google does not wrap that row, so on maps
  narrower than about 560px the credit slid under the Google logo, and on a 375px
  map part of it was cut off. Justin chose the bottom-left spot at every width.
- It looks like Google's credit: small text on a light, see-through background.
- It shows the whole time the map shows. No click, hover or dismiss.
- At phone width (375px), laptop width with the filter panel open, and a wide screen,
  the whole line can be read and it does not cover Google's logo, Google's credit, the
  zoom buttons or the Zoom to Fit button.

## Acceptance criteria

1. Once the map has loaded, the map shows the text "Geodata © OpenStreetMap
   contributors".
2. "OpenStreetMap contributors" is a link to https://www.openstreetmap.org/copyright.
   It opens in a new tab and does not pass the opener (`rel` has `noopener` and
   `noreferrer`).
3. The credit is a Google Maps control at the map's left-bottom position, just above
   the Google logo.
4. The credit shows even when no contact has a location yet.
5. While the map is still loading, or if Google Maps fails to load, there is no credit
   (there is no map to credit).
6. The link can be reached with the keyboard (Tab) and shows a focus ring.

Risky: no

## Questions for the BA

None.
