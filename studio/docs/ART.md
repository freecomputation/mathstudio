# Math Studio • Art direction

The visual reference is a school you can explore through a mid-1990s desktop application. Warm oak frames, saturated blues, gold glints, stepped outlines and a hand-lettered board carry through every subject. The lesson stays legible even when the scenery changes.

![Reference classroom](../reference/Approved-Classroom.png)

## Stage and controls

Use a 3:2 application frame around a 2:1 illustration. At a width of 1,200 pixels the title and menu occupy about 81 pixels, the scene 600 and the toolbar 119. The middle area is the stage. Keep the bottom buttons in their familiar order across every lesson. Each button has a pressed state and a keyboard focus outline.

| Color | Role | Value |
| --- | --- | --- |
| Cobalt | Active title bar | `#101398` |
| Porcelain gray | Desktop controls | `#C6C5CC` |
| Ink | UI text and shadows | `#101334` |
| Deep classroom green | Board under new content | `#004332` |
| Warm chalk | Prompts and strokes | `#FFF9DF` |
| Lemon | Highlight and progress | `#FFE12E` |
| Mint | Correct feedback | `#D2FFCE` |
| Apricot | Retry feedback | `#FFEBCE` |

Use Studio Pixel at regular weight on controls and numerical choices. Use Caveat Bold on the board. For longer feedback use a readable text face. Preserve proportions when scaling diagrams. Use a mark or an explanation alongside color.

## Teaching spaces

| Scene | Setting | Subject cues |
| --- | --- | --- |
| ![Sunlit classroom](../preview/assets/rooms/classroom.webp) | **Classroom** | Books, an abacus and globe introduce counting and parts of a whole. |
| ![Clock tower](../preview/assets/rooms/workshop.webp) | **Clock tower** | Clockwork, models and a bridge suggest measurement, equations and spatial reasoning. |
| ![School fair](../preview/assets/rooms/arcade.webp) | **Fairground** | A prize wheel and games suggest chance, experiments and data. |
| ![Night sky](../preview/assets/rooms/observatory.webp) | **Observatory** | The telescope and orrery introduce coordinate systems and change. |

Each desktop master is 1774 × 887 pixels. Preserve the horizontal and vertical position of the board across transitions. A conservative area for live text begins at (548, 202) and extends 851 × 458 pixels. The example renderer centers a larger transparent grid to leave room for diagram margins. Use the scene plates only as backgrounds. The visible questions, choices and calculations belong to the application.

### Portrait

The four bands in [panoramas.png](../art/panoramas.png) are each 1024 × 384. In order from top to bottom they match the classroom, workshop, arcade and observatory. Use one band above a full-width board with the professor to the left. The preview trims a few pixels at the seams. At phone width the toolbar wraps its readout above the controls. The book changes to a vertical list, and the cabinet changes to three rows with two trophies per row.

## Professor

<img src="../preview/assets/cast/professor.webp" width="500" alt="Teaching, thinking, guiding and celebrating poses">

The character wears a teal knit vest, rolled sleeves, round glasses and a yellow bow tie. Keep the 1254 × 1254 sheet transparent. Each frame measures 627 × 627. Use the same origin for every pose. Size the desktop frame to 35% of stage width, move its left edge 3.2% of stage width offscreen and its bottom edge 6.2% of stage height below the floor. The stage clips the waist.

| Frame | Top left | Use |
| --- | --- | --- |
| teach | 0, 0 | Present a new idea with the pointer. |
| think | 627, 0 | Acknowledge an attempt and allow a retry. |
| guide | 0, 627 | Explain a hint with an open hand. |
| win | 627, 627 | Confirm a correct answer with a thumbs-up. |

Cut between these drawings at the relevant interaction. Avoid stretching the drawing to simulate gestures. Keep any transitions brief and support reduced motion.

## Collection

<img src="../preview/assets/collections/prizes.webp" width="600" alt="Six award sculptures with brass labels">

The 1536 × 1024 sheet has three columns and two rows of 512 × 512 cells. The cabinet previews the collection from the outset. Earning a piece adds a gold marker and a distinct label. A trophy links back to its lessons.

| ID | Display title | Demo pair |
| --- | --- | --- |
| abacus | Counting Frame | Counting Apples and Star Arrays |
| pie | Cherry Pie | Fun with Fractions and Tenths |
| solids | Solid Shapes | Right Triangles and The Sine Ratio |
| scale | Golden Scale | The Number Line and Balance the Scale |
| dice | Lucky Dice | Spin the Wheel and Reading Graphs |
| telescope | Stargazer | Slope of a Line and The Tangent |

The case, school exterior and book use separate text-free plates. Place controls and editable labels on top. The book has a center binding that must remain clear. Use the [manifest](../manifest.json) for exact crop and layout coordinates. All award props are decorative. For instruction use the [parameterized drawings](../ui/diagrams/README.md).

## Continuity

The [original prompts](art-prompts.json) record the built-in image generation workflow. The approved classroom is the primary style reference. Use the blank classroom as the layout reference for new rooms. Make a new empty location and a matching portrait band, then test them with the longest prompt, the guiding pose, enlarged illustrations, feedback and a narrow phone. Keep the original layers available for regression checks.
