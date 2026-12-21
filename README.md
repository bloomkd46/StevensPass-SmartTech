# Stevens Pass SmartTech
A simple website to quickly tech gear in the Stevens Pass Ski Resort Ski & Ride School. This project is built with Angular and deployed with Firebase.

## Calculator tests

Use the Node version in `.nvmrc`, install with `yarn install --frozen-lockfile`, and run `yarn test`. The build workflow runs the same suite before building.

The tests compare the calculator with the Epic Mountain Rentals photos and the [HEAD/TYROLIA release/retention chart](https://www.ajmotionsports.com/wp-content/uploads/2022/01/Release_Chart_EN.pdf). The school inventory fixture records the app's current ski lengths and boot sole lengths. Confirm those values against the equipment before changing the fixture.

### Differences from the photographed charts

- The release chart has rows A–P. SmartTech includes A–M and shows no setting for an empty cell. The printed chart specifies a same-row lookup for empty cells.
- The configured ski lengths at 3′0″, 5′7″, and 5′11″ are 67, 147, and 157 cm. The Type 1 column in the Epic photo shows 68, 148, and 158 cm at those heights.
- The boot-size comparison uses the printed US columns. The handwritten women’s sizes are outside that comparison.
