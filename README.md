# Bela (বেলা)

**Smart Surplus Food Sale & Gift Management System**

Kitchens share food they could not serve. Shelters receive it as a gift, and anyone can buy some at a low price, while it is still safe to eat.

**Live demo:** https://rifat-git-dev.github.io/bela/

## Run it

```
npm install
npm run dev
```

Open http://localhost:3230 and choose a sample account.

## Accounts

| Role | What they do |
|---|---|
| Kitchen | Gifts or sells extra food, earns badges for gifting |
| Buyer | Buys meals at a low price and collects them with a code |
| Shelter | Requests gifted meals, after a moderator approves it |
| Volunteer | Checks the food, carries it, and confirms both ends with codes |
| Moderator | Approves shelters, finds volunteers, solves problems |
| Super Admin | Everything a moderator does, plus roles, totals and limits |

## Adda, the community chat

A pop-up chat with four topics: Gifts, Needs, Food safety and Volunteers. Kitchens gift food from it, shelters receive food or ask for it, and a gift that answers a request is kept for that shelter. Phone numbers and delivery codes are blocked, and anyone can report a message to a moderator.

**Talk privately** under a message opens a separate talk with its writer. On a gift, the kitchen, the receiver and the volunteer can also reach each other. A moderator can read a private talk only after one of the two people reports it.

## Main rules

- The map is a real street map: tiles from OpenFreeMap, data from OpenStreetMap, shown with MapLibre. It needs no key. The credit on the map must stay.
- Routes and distances between areas are real driving routes, saved in `lib/road-km.json` and `lib/road-paths.json`. After changing `lib/areas.ts`, run `node --experimental-strip-types scripts/roads.mjs`.
- Area, road and water names on the map come from our own checked list in `lib/names.ts`, in English and Bangla. A road or pond that is not in the list is drawn without a name. Names and price tags move to a free side of the food pictures (`lib/tidy.ts`).
- Travel times assume 10 km an hour plus 15 minutes to pack, so they are estimates.
- Everything can be read in Bangla or English. All Bangla words are in `lib/bn.ts`; what people write themselves stays as they wrote it.
- Every food has a short description, and the kitchen must say whether it has beef, mutton, chicken, fish, egg, milk or nuts.
- Available meals = total − every order and request that was not cancelled.
- A sale stops early so the rest can still reach a shelter as a gift.
- A shelter can only request food that can arrive before its safe time ends.
- Badges count only gifted meals that were delivered: Mutho 10, Thala 50, Hari 200, Dekchi 500.
- Nothing can be handed over after the safe time.

## Phase 1 limits

Records stay in one browser and there are no passwords. People, prices, distances and safe hours are sample values. Phase 2 adds a shared database and real sign-in.

## Publish to GitHub Pages

`npm run build:pages` writes the site to `out`. That folder is published from the `gh-pages` branch.
