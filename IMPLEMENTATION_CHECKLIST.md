# Party Planner x Swiggy MCP Implementation Checklist

## Product Name

Working title: HostPilot

## Source Constraints From Swiggy Builders Docs

- Swiggy MCP exposes three independent streamable HTTP MCP servers: Food, Instamart, and Dineout.
- This app needs Food and Instamart first.
- Food endpoint: `https://mcp.swiggy.com/food`
- Instamart endpoint: `https://mcp.swiggy.com/im`
- Auth is OAuth 2.1 with PKCE, not a static API key.
- Access tokens last 5 days in v1; refresh tokens are not wired yet, so retry auth on 401.
- Food and Instamart carts/orders are separate.
- Food cart is tied to one restaurant. Multi-restaurant ordering must be represented as separate carts/orders or user-confirmed batches.
- Builders Club v1 examples call out COD-only checkout and a food cart cap of Rs 1000.
- Always resolve saved addresses before search by calling `get_addresses`.
- Confirm cart totals with the user before calling real checkout/order tools.

## Phase 0: Repo And App Foundation

- [x] Pick stack: Next.js + React + TypeScript.
- [x] Create app shell with MVP single-screen flow:
  - [x] `/` questionnaire, menu workspace, and final review.
  - [ ] `/plan/:id` menu workspace.
  - [ ] `/plan/:id/checkout` final review.
- [x] Add domain models:
  - [x] PartyProfile
  - [x] MenuCategory
  - [x] MenuItem
  - [x] OrderCookDecision
  - [x] BudgetEstimate
  - [x] TimelineTask
  - [ ] DietaryRestriction
  - [ ] SwiggyFoodCandidate
  - [ ] InstamartIngredientCandidate
  - [ ] FeedbackMemory
- [ ] Add local persistence for MVP:
  - [ ] Browser localStorage or SQLite.
  - [ ] Upgrade path to Postgres later.
- [x] Add environment handling:
  - [x] `GEMINI_API_KEY` for menu AI if available.
  - [ ] Swiggy OAuth client config placeholders.

## Phase 1: Party Profiling

- [x] Build questionnaire UI:
  - [x] Guest count.
  - [x] Cuisine preference.
  - [x] Veg/non-veg/mixed.
  - [x] Meal type.
  - [x] Theme.
  - [x] Cultural specificity.
  - [x] Dietary accommodations.
  - [x] Budget target.
  - [x] Party time.
  - [x] Open description field.
- [ ] Add profile validation:
  - [ ] Guest count must be positive.
  - [ ] Party time required for timeline planner.
  - [ ] Dietary restrictions normalized into structured tags.
- [ ] Store completed party profile.

## Phase 2: AI Menu Generation

- [x] Build AI menu generator service.
- [x] Use Gemini if `GEMINI_API_KEY` is present; otherwise use deterministic mock generator.
- [x] Generate 4-5 options for:
  - [x] Drinks
  - [x] Starters
  - [x] Mains
  - [x] Breads
  - [x] Desserts
  - [x] Extras/Condiments
- [x] Add metadata per item:
  - [x] Cuisine/culture fit.
  - [x] Dietary status.
  - [x] Spice level.
  - [x] Cook time estimate.
  - [x] Budget tier.
  - [x] Serving role.
  - [ ] Order availability search term.
- [x] Render tappable category cards.
- [x] Add `+ Add Custom` search slot per category.

## Phase 3: Dietary And Cultural Validators

- [x] Dietary Accommodation Matrix:
  - [x] Jain-safe.
  - [x] Can be modified.
  - [x] Contains onion/garlic.
  - [x] Gluten-free.
  - [ ] Dairy-free.
  - [ ] Nut risk.
- [x] Cultural Menu Validator:
  - [x] Mark culturally aligned dishes.
  - [x] Warn on off-theme items.
  - [ ] Suggest replacements.
- [x] Serving Size Validator:
  - [x] Detect too few starters/mains/drinks.
  - [ ] Detect likely over-ordering.
  - [x] Suggest add/remove changes.

## Phase 4: Order Vs Cook Split

- [x] Finalized menu view with item-level toggles:
  - [x] Will Order via Swiggy Food.
  - [x] Will Cook via Instamart plus recipe.
- [ ] Bulk actions:
  - [ ] Mark category as Order.
  - [ ] Mark category as Cook.
  - [ ] Mixed strategy recommendation.
- [x] Show live totals:
  - [x] Swiggy estimate.
  - [x] Instamart estimate.
  - [ ] Already-have-at-home estimate.
  - [x] Per-guest estimate.

## Phase 5A: Swiggy Food MCP Ordering Flow

- [ ] Implement Swiggy MCP client wrapper.
- [ ] Implement OAuth 2.1 PKCE helper.
- [ ] Food tools:
  - [ ] `get_addresses`
  - [ ] `search_restaurants`
  - [ ] `search_menu`
  - [ ] `get_restaurant_menu`
  - [ ] `update_food_cart`
  - [ ] `get_food_cart`
  - [ ] `fetch_food_coupons`
  - [ ] `apply_food_coupon`
  - [ ] `place_food_order`
  - [ ] `get_food_orders`
  - [ ] `track_food_order`
- [ ] For each order item:
  - [ ] Search restaurants/menu candidates.
  - [ ] Filter open restaurants only.
  - [ ] Show rating, distance, price, and delivery ETA.
  - [ ] Calculate recommended portions.
  - [ ] Warn if cart exceeds Rs 1000 cap.
  - [ ] Warn that different restaurants require separate orders.
- [ ] Confirm before real `place_food_order`.
- [ ] On 5xx during order placement, check `get_food_orders` before retry.

## Phase 5B: Instamart Cooking Flow

- [ ] Recipe card generator:
  - [ ] Ingredients with quantities.
  - [ ] Prep steps.
  - [ ] Cook time.
  - [ ] Make-ahead notes.
- [ ] Ingredient pantry checklist:
  - [ ] Already have.
  - [ ] Need to buy.
  - [ ] Substitute accepted.
- [ ] Instamart tools:
  - [ ] `get_addresses`
  - [ ] `search_products`
  - [ ] `your_go_to_items`
  - [ ] `update_cart`
  - [ ] `get_cart`
  - [ ] `checkout`
  - [ ] `get_orders`
  - [ ] `track_order`
- [ ] Match ingredients to products.
- [ ] Handle out-of-stock with smart substitutions.
- [ ] Confirm before real `checkout`.

## Phase 6: Budget Tracker

- [x] Running estimate panel.
- [x] Split estimate by:
  - [x] Food orders.
  - [x] Instamart groceries.
  - [ ] Already available at home.
- [x] Mark menu items:
  - [x] Budget-friendly.
  - [x] Standard.
  - [x] Premium.
- [x] Warn when user crosses budget.
- [ ] Suggest cheaper swaps.

## Phase 7: Timeline Planner And Checklist

- [x] Generate event timeline from party time.
- [x] Add blocks:
  - [x] Night before.
  - [x] Morning of.
  - [x] 2 hours before.
  - [x] 1 hour before.
  - [x] 30 minutes before.
- [x] Include Swiggy order timing.
- [x] Include Instamart delivery timing.
- [ ] Generate printable prep checklist.

## Phase 8: Party Intelligence Features

- [ ] Party Memory:
  - [ ] Store previous party profiles.
  - [ ] Store menu decisions.
  - [ ] Store order/cook behavior.
  - [ ] Offer repeat menu flows.
- [x] Leftover Predictor:
  - [x] Predict likely leftovers.
  - [x] Suggest storage durations.
  - [ ] Suggest next-day reuse ideas.
- [x] Weather Integration:
  - [ ] Fetch weather by location/date if available.
  - [x] Bias menu toward hot/cold/rainy adjustments.
- [x] Group Bill Split:
  - [x] Split total among co-hosts.
  - [ ] Generate UPI payment links.
- [ ] Post-Party Feedback:
  - [ ] Capture hits.
  - [ ] Capture leftovers.
  - [ ] Capture missing quantities.
  - [ ] Feed future suggestions.

## Phase 9: Final Review And Checkout

- [x] Combined review:
  - [x] Swiggy Food orders.
  - [x] Instamart cart.
  - [x] Cook timeline.
  - [x] Budget.
  - [x] Dietary coverage.
  - [x] Cultural validation.
- [ ] One-click checkout orchestration:
  - [ ] Confirm Food orders separately if multi-restaurant.
  - [ ] Confirm Instamart cart.
  - [ ] Show COD/payment constraints from Swiggy v1.
- [ ] Tracking dashboard after checkout.

## Phase 10: Testing And Demo

- [ ] Unit tests for:
  - [ ] Portion calculator.
  - [ ] Budget estimator.
  - [ ] Dietary validator.
  - [ ] Cultural validator.
  - [ ] Timeline generator.
  - [ ] Ingredient quantity scaling.
- [ ] Mock MCP tests:
  - [ ] Food restaurant/menu/cart/order flow.
  - [ ] Instamart product/cart/checkout flow.
  - [ ] 401 reauth.
  - [ ] 5xx order retry guard.
  - [ ] Out-of-stock substitution.
- [x] Browser smoke test:
  - [x] Questionnaire.
  - [x] Menu generation API.
  - [x] Order/cook split renders.
  - [x] Final review renders.
- [ ] Record demo for Swiggy Builders access.

## MVP Cut

- [ ] Questionnaire.
- [ ] AI/mock menu generation.
- [ ] Tappable menu category cards.
- [ ] Order/cook split.
- [ ] Budget tracker.
- [ ] Dietary and cultural validation.
- [ ] Recipe and ingredient checklist.
- [ ] Mock Swiggy Food and Instamart flows.
- [ ] Final review timeline.

## Production Cut

- [ ] Real Swiggy OAuth.
- [ ] Real Food MCP integration.
- [ ] Real Instamart MCP integration.
- [ ] Real checkout confirmations.
- [ ] Observability and error reporting.
- [ ] Production access application/demo.
