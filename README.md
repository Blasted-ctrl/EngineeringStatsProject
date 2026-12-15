# Warehouse order accuracy planner

My final project for IMSE 317 (Engineering Probability and Statistics) at UM-Dearborn.

Live site: https://engineeringstats.netlify.app

I intern on the software side of a warehouse, and a lot of the everyday questions there turn out to be probability questions. How many cartons do we need to scan before we trust a pallet? Is four mis-picks in one shift bad luck or an actual problem? Why does the scanner keep flagging orders that end up being fine? This page takes each of those, puts it into a model from the course, and lets you move the inputs around to see what happens.

## What's on the page

1. Pallet audit: hypergeometric distribution (3.5)
2. Mis-picks per shift: binomial distribution, mean and variance (3.3, 3.4)
3. Scanner flags: conditional probability, Bayes' theorem and independence (2.4, 2.5)
4. Time between conveyor jams: exponential distribution and its CDF (4.2, 4.4)

The scanner one was my favorite to work out. With a 95% accurate scanner and a 2% false alarm rate, a flagged order is only actually wrong about 19% of the time, because real errors are so rare to begin with.

## Running it

```bash
npm install
npm run dev
npm test
```

`npm test` runs a few checks on the math. I compared the expected values against the same formulas in Python.

## Deploying

It's a plain Vite + TypeScript site with no backend, so it deploys to Netlify with the settings in `netlify.toml` (build command `npm run build`, publish folder `dist`).

## Caveats

All the numbers are made up for the demo, nothing comes from real company data. The models also assume things are independent when in a real warehouse they usually aren't. The written report goes into that more.
