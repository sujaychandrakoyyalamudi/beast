/* Fuel data: foods, meals, plans and copy. Plain data only; the rules that use it live in js/logic/nutrition.js.
   Numbers are per serving and rounded. Plain foods: USDA FoodData Central. Packaged and restaurant foods: labels and
   chain nutrition pages (December 2026). Prices: typical US store-brand prices, December 2026.
   Strings may hold {tokens} (protein, close, bed, caffeine ...) that logic fills in from the user's own profile. */

/* ---------------------------------------------------------------- meals of the day */
/* share = part of the day's energy, protein = part of the day's protein; the last 5% of energy is flexible. */
export const SLOTS = [
  { id: 'breakfast', name: 'Breakfast', short: 'Breakfast', share: 0.22, protein: 0.2, icon: 'sun' },
  { id: 'lunch', name: 'Lunch', short: 'Lunch', share: 0.26, protein: 0.27, icon: 'bowl' },
  { id: 'snack', name: 'Afternoon snack', short: 'Snack', share: 0.09, protein: 0.07, icon: 'apple' },
  { id: 'dinner', name: 'Dinner', short: 'Dinner', share: 0.28, protein: 0.3, icon: 'fuel' },
  { id: 'evening', name: 'Evening snack', short: 'Evening', share: 0.1, protein: 0.13, icon: 'moon' },
];

/* ---------------------------------------------------------------- quick-log foods */
/* p protein, c carbs, f fat, fib fiber (g) · soda = regular-soda units (1 = 12 oz can) · caf = caffeine (mg) · k = search words */
export const FOOD_CATS = [
  { id: 'hand', name: 'Hand portions', icon: 'hand' },
  { id: 'protein', name: 'Meat & fish', icon: 'fuel' },
  { id: 'dairy', name: 'Dairy & eggs', icon: 'egg' },
  { id: 'grains', name: 'Grains', icon: 'bowl' },
  { id: 'beans', name: 'Beans & nuts', icon: 'bowl' },
  { id: 'produce', name: 'Fruit & veg', icon: 'apple' },
  { id: 'fats', name: 'Fats & sauces', icon: 'drop' },
  { id: 'sweets', name: 'Snacks & sweets', icon: 'cookie' },
  { id: 'drinks', name: 'Drinks', icon: 'soda' },
  { id: 'coffee', name: 'Coffee & shakes', icon: 'mug' },
  { id: 'fast', name: 'Fast food', icon: 'store' },
  { id: 'texmex', name: 'Tex-Mex & BBQ', icon: 'flame' },
  { id: 'gas', name: 'Gas station', icon: 'store' },
  { id: 'alcohol', name: 'Alcohol', icon: 'glass' },
];

export const FOODS = [
  /* Hand portions */
  { id: 'hp_palm', cat: 'hand', name: 'Palm of protein (meat, fish, eggs)', s: '1 palm', kcal: 145, p: 24, c: 0, f: 5, fib: 0, k: 'hand meat' },
  { id: 'hp_fist', cat: 'hand', name: 'Fist of vegetables', s: '1 fist', kcal: 25, p: 2, c: 5, f: 0, fib: 2, k: 'hand veggies' },
  { id: 'hp_cupped', cat: 'hand', name: 'Cupped hand of carbs or fruit', s: '1 cupped hand', kcal: 120, p: 3, c: 25, f: 1, fib: 3, k: 'hand rice' },
  { id: 'hp_thumb', cat: 'hand', name: 'Thumb of fat (oil, butter, nuts, cheese)', s: '1 thumb', kcal: 100, p: 2, c: 2, f: 9, fib: 0, k: 'hand' },
  /* Meat, fish and protein */
  { id: 'q_chicken_breast', cat: 'protein', name: 'Chicken breast, cooked', s: '4 oz (113 g)', kcal: 185, p: 35, c: 0, f: 4, fib: 0, k: 'grilled' },
  { id: 'q_chicken_thigh', cat: 'protein', name: 'Chicken thigh, no skin, cooked', s: '4 oz (113 g)', kcal: 200, p: 28, c: 0, f: 9, fib: 0 },
  { id: 'q_rotisserie', cat: 'protein', name: 'Rotisserie chicken, no skin', s: '4 oz (113 g)', kcal: 190, p: 29, c: 0, f: 8, fib: 0 },
  { id: 'q_ground_turkey', cat: 'protein', name: 'Ground turkey 93%, cooked', s: '4 oz (113 g)', kcal: 240, p: 31, c: 0, f: 13, fib: 0 },
  { id: 'q_ground_beef_80', cat: 'protein', name: 'Ground beef 80/20, cooked', s: '4 oz (113 g)', kcal: 280, p: 27, c: 0, f: 18, fib: 0, k: 'hamburger mince' },
  { id: 'q_sirloin', cat: 'protein', name: 'Sirloin steak, cooked', s: '4 oz (113 g)', kcal: 210, p: 34, c: 0, f: 7, fib: 0, k: 'beef' },
  { id: 'q_white_fish', cat: 'protein', name: 'Tilapia or other white fish, cooked', s: '4 oz (113 g)', kcal: 145, p: 30, c: 0, f: 3, fib: 0, k: 'cod fillet' },
  { id: 'q_tuna_can', cat: 'protein', name: 'Light tuna in water', s: '5 oz can, drained', kcal: 95, p: 22, c: 0, f: 1, fib: 0, k: 'fish canned' },
  { id: 'q_deli_turkey', cat: 'protein', name: 'Deli turkey', s: '4 oz (113 g)', kcal: 115, p: 18, c: 3, f: 3, fib: 0, k: 'lunch meat ham cold cuts' },
  { id: 'q_bacon', cat: 'protein', name: 'Bacon, cooked', s: '2 slices', kcal: 90, p: 6, c: 0, f: 7, fib: 0 },
  /* Dairy and eggs */
  { id: 'q_egg', cat: 'dairy', name: 'Egg, whole', s: '1 large', kcal: 80, p: 6, c: 1, f: 5, fib: 0, k: 'boiled scrambled fried' },
  { id: 'q_greek_yogurt', cat: 'dairy', name: 'Greek yogurt, plain nonfat', s: '3/4 cup (170 g)', kcal: 100, p: 17, c: 6, f: 1, fib: 0, k: 'yoghurt' },
  { id: 'q_cottage', cat: 'dairy', name: 'Cottage cheese, 2%', s: '1/2 cup (113 g)', kcal: 90, p: 12, c: 5, f: 3, fib: 0 },
  { id: 'q_milk', cat: 'dairy', name: 'Milk, 2%', s: '1 cup (8 oz)', kcal: 120, p: 8, c: 12, f: 5, fib: 0 },
  { id: 'q_shred_cheese', cat: 'dairy', name: 'Shredded cheese', s: '1/4 cup (28 g)', kcal: 100, p: 7, c: 0, f: 8, fib: 0, k: 'cheddar mexican' },
  { id: 'q_string_cheese', cat: 'dairy', name: 'String cheese', s: '1 stick', kcal: 70, p: 7, c: 1, f: 4, fib: 0, k: 'mozzarella' },
  /* Grains and starches */
  { id: 'q_rice', cat: 'grains', name: 'White rice, cooked', s: '1 cup', kcal: 205, p: 4, c: 44, f: 0, fib: 1, k: 'jasmine' },
  { id: 'q_pasta', cat: 'grains', name: 'Pasta, cooked', s: '1 cup (140 g)', kcal: 220, p: 8, c: 43, f: 1, fib: 2, k: 'spaghetti noodles' },
  { id: 'q_oats', cat: 'grains', name: 'Oats, dry', s: '1/2 cup (40 g)', kcal: 150, p: 5, c: 27, f: 3, fib: 4, k: 'oatmeal' },
  { id: 'q_bread', cat: 'grains', name: 'Whole-wheat bread', s: '1 slice', kcal: 80, p: 4, c: 14, f: 1, fib: 2, k: 'toast' },
  { id: 'q_flour_tortilla', cat: 'grains', name: 'Flour tortilla, 8-inch', s: '1 tortilla', kcal: 145, p: 4, c: 24, f: 4, fib: 1, k: 'wrap' },
  { id: 'q_corn_tortilla', cat: 'grains', name: 'Corn tortilla, 6-inch', s: '1 tortilla', kcal: 55, p: 1, c: 12, f: 1, fib: 2 },
  { id: 'q_cereal', cat: 'grains', name: 'Plain oat cereal', s: '1 cup (28 g)', kcal: 105, p: 3, c: 20, f: 2, fib: 3, k: 'cheerios' },
  { id: 'q_baked_potato', cat: 'grains', name: 'Baked potato, plain', s: '1 medium', kcal: 170, p: 5, c: 37, f: 0, fib: 4 },
  { id: 'q_mac_cheese', cat: 'grains', name: 'Boxed mac and cheese, prepared', s: '1 cup', kcal: 375, p: 10, c: 47, f: 16, fib: 2, k: 'macaroni' },
  { id: 'q_ramen', cat: 'grains', name: 'Instant ramen', s: '1 pack (3 oz)', kcal: 375, p: 9, c: 51, f: 15, fib: 2, k: 'noodles' },
  /* Beans and nuts */
  { id: 'q_beans', cat: 'beans', name: 'Black or pinto beans, canned', s: '1/2 cup', kcal: 110, p: 7, c: 20, f: 0, fib: 8, k: 'frijoles' },
  { id: 'q_refried', cat: 'beans', name: 'Refried beans, canned', s: '1/2 cup', kcal: 105, p: 6, c: 16, f: 2, fib: 4 },
  { id: 'q_peanut_butter', cat: 'beans', name: 'Peanut butter', s: '2 Tbsp (32 g)', kcal: 190, p: 7, c: 7, f: 16, fib: 2, k: 'pb' },
  { id: 'q_peanuts', cat: 'beans', name: 'Peanuts, roasted', s: '1 oz (small handful)', kcal: 165, p: 7, c: 6, f: 14, fib: 2 },
  /* Fruit and vegetables */
  { id: 'q_banana', cat: 'produce', name: 'Banana', s: '1 medium', kcal: 105, p: 1, c: 27, f: 0, fib: 3 },
  { id: 'q_apple', cat: 'produce', name: 'Apple', s: '1 medium', kcal: 95, p: 0, c: 25, f: 0, fib: 4 },
  { id: 'q_orange', cat: 'produce', name: 'Orange', s: '1 medium', kcal: 70, p: 1, c: 18, f: 0, fib: 3 },
  { id: 'q_avocado', cat: 'produce', name: 'Avocado', s: '1/2', kcal: 110, p: 1, c: 6, f: 10, fib: 5 },
  { id: 'q_cooked_veg', cat: 'produce', name: 'Broccoli or green beans, cooked, no butter', s: '1 cup', kcal: 45, p: 4, c: 9, f: 0, fib: 5, k: 'vegetables veggies' },
  { id: 'q_salad', cat: 'produce', name: 'Green salad, no dressing', s: '2 cups', kcal: 25, p: 2, c: 6, f: 0, fib: 3, k: 'lettuce greens' },
  /* Fats and sauces */
  { id: 'q_oil', cat: 'fats', name: 'Cooking oil', s: '1 Tbsp', kcal: 125, p: 0, c: 0, f: 14, fib: 0, k: 'olive canola' },
  { id: 'q_butter', cat: 'fats', name: 'Butter', s: '1 Tbsp', kcal: 100, p: 0, c: 0, f: 12, fib: 0 },
  { id: 'q_mayo', cat: 'fats', name: 'Mayonnaise, regular', s: '1 Tbsp', kcal: 95, p: 0, c: 0, f: 10, fib: 0 },
  { id: 'q_ranch', cat: 'fats', name: 'Ranch dressing', s: '2 Tbsp', kcal: 130, p: 0, c: 2, f: 13, fib: 0, k: 'sauce dip' },
  { id: 'q_bbq_sauce', cat: 'fats', name: 'BBQ sauce', s: '2 Tbsp', kcal: 70, p: 0, c: 17, f: 0, fib: 0 },
  { id: 'q_sour_cream', cat: 'fats', name: 'Sour cream', s: '2 Tbsp', kcal: 50, p: 1, c: 1, f: 5, fib: 0 },
  /* Snacks and sweets */
  { id: 'q_tortilla_chips', cat: 'sweets', name: 'Tortilla chips', s: '1 oz (about 10-12 chips)', kcal: 135, p: 2, c: 19, f: 6, fib: 2, k: 'nachos' },
  { id: 'q_potato_chips', cat: 'sweets', name: 'Potato chips', s: '1 oz (small bag)', kcal: 150, p: 2, c: 15, f: 10, fib: 1, k: 'lays crisps' },
  { id: 'q_popcorn', cat: 'sweets', name: 'Popcorn, air-popped', s: '3 cups', kcal: 95, p: 3, c: 19, f: 1, fib: 4 },
  { id: 'q_granola_bar', cat: 'sweets', name: 'Crunchy granola bars', s: '1 pack (2 bars)', kcal: 190, p: 3, c: 29, f: 7, fib: 2, k: 'nature valley' },
  { id: 'q_protein_bar', cat: 'sweets', name: 'Protein bar (Quest type)', s: '1 bar', kcal: 190, p: 21, c: 22, f: 8, fib: 12 },
  { id: 'q_snickers', cat: 'sweets', name: 'Snickers', s: '1 bar (1.86 oz)', kcal: 260, p: 4, c: 32, f: 13, fib: 1, k: 'candy chocolate' },
  { id: 'q_reeses', cat: 'sweets', name: 'Peanut butter cups', s: '1 pack (2 cups)', kcal: 215, p: 4, c: 23, f: 13, fib: 2, k: 'reeses candy chocolate' },
  { id: 'q_cookies', cat: 'sweets', name: 'Chocolate chip cookies, store-bought', s: '2 small (1 oz)', kcal: 140, p: 1, c: 18, f: 7, fib: 1, k: 'biscuits' },
  { id: 'q_sandwich_cookies', cat: 'sweets', name: 'Chocolate sandwich cookies', s: '3 cookies (34 g)', kcal: 160, p: 2, c: 24, f: 6, fib: 1, k: 'oreo' },
  { id: 'q_donut', cat: 'sweets', name: 'Glazed donut', s: '1 medium', kcal: 255, p: 4, c: 29, f: 14, fib: 1, k: 'doughnut' },
  { id: 'q_ice_cream', cat: 'sweets', name: 'Vanilla ice cream, regular', s: '2/3 cup (88 g)', kcal: 180, p: 3, c: 21, f: 10, fib: 1, k: 'dessert' },
  /* Drinks */
  { id: 'q_water', cat: 'drinks', name: 'Water or sparkling water', s: 'any', kcal: 0, p: 0, c: 0, f: 0, fib: 0 },
  { id: 'q_diet_soda', cat: 'drinks', name: 'Diet or zero-sugar soda', s: '12 oz can', kcal: 0, p: 0, c: 0, f: 0, fib: 0, caf: 40, k: 'coke zero diet pepsi pop' },
  { id: 'q_coke_12', cat: 'drinks', name: 'Coca-Cola', s: '12 oz can', kcal: 140, p: 0, c: 39, f: 0, fib: 0, soda: 1, caf: 34, k: 'coke pepsi soda pop cola' },
  { id: 'q_coke_20', cat: 'drinks', name: 'Coca-Cola', s: '20 oz bottle', kcal: 240, p: 0, c: 65, f: 0, fib: 0, soda: 2, caf: 57, k: 'coke pepsi soda pop cola' },
  { id: 'q_drpepper_12', cat: 'drinks', name: 'Dr Pepper', s: '12 oz can', kcal: 150, p: 0, c: 40, f: 0, fib: 0, soda: 1, caf: 41, k: 'soda pop' },
  { id: 'q_drpepper_20', cat: 'drinks', name: 'Dr Pepper', s: '20 oz bottle', kcal: 250, p: 0, c: 66, f: 0, fib: 0, soda: 2, caf: 68, k: 'soda pop' },
  { id: 'q_mtndew_20', cat: 'drinks', name: 'Mountain Dew', s: '20 oz bottle', kcal: 290, p: 0, c: 77, f: 0, fib: 0, soda: 2, caf: 90, k: 'soda pop' },
  { id: 'q_bigred_12', cat: 'drinks', name: 'Big Red', s: '12 oz can', kcal: 150, p: 0, c: 38, f: 0, fib: 0, soda: 1, caf: 38, k: 'soda pop' },
  { id: 'q_fountain_med', cat: 'drinks', name: 'Fountain soda, medium', s: '1 (about 21 oz cup with ice)', kcal: 210, p: 0, c: 57, f: 0, fib: 0, soda: 2, k: 'coke pop' },
  { id: 'q_sweet_tea', cat: 'drinks', name: 'Sweet tea, bottled', s: '18.5 oz', kcal: 190, p: 0, c: 48, f: 0, fib: 0, soda: 1, k: 'iced' },
  { id: 'q_sports_drink', cat: 'drinks', name: 'Sports drink', s: '20 oz', kcal: 140, p: 0, c: 36, f: 0, fib: 0, soda: 1, k: 'gatorade powerade' },
  { id: 'q_horchata', cat: 'drinks', name: 'Horchata', s: '16 oz', kcal: 210, p: 1, c: 45, f: 3, fib: 0, soda: 2 },
  /* Coffee, energy and shakes */
  { id: 'q_coffee_black', cat: 'coffee', name: 'Coffee, black', s: '12 oz', kcal: 5, p: 0, c: 0, f: 0, fib: 0, caf: 140 },
  { id: 'q_coffee_cream', cat: 'coffee', name: 'Coffee, 2 Tbsp half-and-half + 2 tsp sugar', s: '12 oz', kcal: 75, p: 1, c: 10, f: 3, fib: 0, caf: 140, k: 'latte milk' },
  { id: 'q_energy_drink', cat: 'coffee', name: 'Energy drink, regular', s: '16 oz can', kcal: 230, p: 1, c: 57, f: 0, fib: 0, soda: 2, caf: 160, k: 'monster red bull' },
  { id: 'q_protein_shake', cat: 'coffee', name: 'Ready-to-drink protein shake', s: '11.5 oz bottle', kcal: 160, p: 30, c: 5, f: 3, fib: 3, k: 'premier fairlife' },
  /* Fast food */
  { id: 'q_med_fries', cat: 'fast', name: 'Fries, medium, fast food', s: '1 medium', kcal: 420, p: 5, c: 45, f: 24, fib: 5, k: 'french' },
  { id: 'q_cfa_grilled_nuggets', cat: 'fast', name: 'Chick-fil-A Grilled Nuggets', s: '8-count', kcal: 130, p: 25, c: 1, f: 3, fib: 0, k: 'chick fil a cfa chicken' },
  { id: 'q_cfa_sandwich', cat: 'fast', name: 'Chick-fil-A Chicken Sandwich', s: '1 sandwich', kcal: 420, p: 29, c: 41, f: 16, fib: 1, k: 'chick fil a cfa' },
  { id: 'q_tb_crunchy_taco', cat: 'fast', name: 'Taco Bell Crunchy Taco', s: '1 taco', kcal: 170, p: 8, c: 13, f: 9, fib: 3, k: 'tacobell' },
  { id: 'q_tb_bean_burrito', cat: 'fast', name: 'Taco Bell Bean Burrito', s: '1 burrito', kcal: 360, p: 13, c: 54, f: 10, fib: 8, k: 'tacobell' },
  { id: 'q_mcdouble', cat: 'fast', name: 'McDouble', s: '1 burger', kcal: 390, p: 22, c: 32, f: 20, fib: 2, k: 'mcdonalds burger cheeseburger' },
  { id: 'q_egg_mcmuffin', cat: 'fast', name: 'Egg McMuffin', s: '1 sandwich', kcal: 310, p: 17, c: 30, f: 13, fib: 2, k: 'mcdonalds breakfast' },
  { id: 'q_canes_box', cat: 'fast', name: "Raising Cane's Box Combo, no drink", s: '1 box', kcal: 1290, p: 62, c: 98, f: 72, fib: 11, k: 'canes chicken tenders fingers' },
  { id: 'q_chipotle_bowl', cat: 'fast', name: 'Chipotle bowl: chicken, rice, beans, salsa, cheese', s: '1 bowl', kcal: 655, p: 51, c: 67, f: 21, fib: 9, k: 'burrito' },
  { id: 'q_subway_turkey', cat: 'fast', name: 'Subway turkey sub, no mayo', s: '6-inch', kcal: 270, p: 19, c: 40, f: 4, fib: 4, k: 'sandwich' },
  { id: 'q_pizza_slice', cat: 'fast', name: 'Pepperoni pizza', s: '1 slice of a 14-inch', kcal: 315, p: 13, c: 36, f: 13, fib: 3 },
  /* Tex-Mex and BBQ */
  { id: 'q_enchilada', cat: 'texmex', name: 'Cheese enchilada', s: '1 enchilada', kcal: 375, p: 15, c: 21, f: 25, fib: 3 },
  { id: 'q_beef_taco', cat: 'texmex', name: 'Beef soft taco, restaurant', s: '1 taco', kcal: 295, p: 17, c: 24, f: 14, fib: 2 },
  { id: 'q_breakfast_taco', cat: 'texmex', name: 'Breakfast taco: egg, cheese, sausage', s: '1 small', kcal: 300, p: 12, c: 25, f: 17, fib: 1 },
  { id: 'q_tamale', cat: 'texmex', name: 'Pork tamale, restaurant size', s: '1 (142 g)', kcal: 245, p: 10, c: 22, f: 13, fib: 3 },
  { id: 'q_fajitas', cat: 'texmex', name: 'Chicken fajitas plate, no tortillas', s: '1 plate', kcal: 510, p: 63, c: 22, f: 20, fib: 3 },
  { id: 'q_spanish_rice', cat: 'texmex', name: 'Mexican rice', s: '1/2 cup', kcal: 105, p: 2, c: 18, f: 3, fib: 1 },
  { id: 'q_queso', cat: 'texmex', name: 'Queso dip, restaurant', s: '1/4 cup (2 oz)', kcal: 120, p: 5, c: 5, f: 9, fib: 0 },
  { id: 'q_brisket_lean', cat: 'texmex', name: 'Brisket, lean slices', s: '4 oz (113 g)', kcal: 325, p: 33, c: 0, f: 21, fib: 0 },
  { id: 'q_smoked_turkey', cat: 'texmex', name: 'Smoked turkey breast', s: '4 oz (113 g)', kcal: 145, p: 30, c: 0, f: 2, fib: 0 },
  { id: 'q_sausage_link', cat: 'texmex', name: 'Smoked sausage link', s: '1 link (4 oz)', kcal: 355, p: 16, c: 3, f: 30, fib: 0 },
  { id: 'q_potato_salad', cat: 'texmex', name: 'Potato salad', s: '1/2 cup', kcal: 195, p: 2, c: 20, f: 12, fib: 2 },
  /* Gas station */
  { id: 'q_kolache', cat: 'gas', name: 'Sausage and cheese kolache', s: '1 kolache', kcal: 260, p: 7, c: 24, f: 15, fib: 1, k: 'klobasnek pig blanket' },
  { id: 'q_hot_dog', cat: 'gas', name: 'Hot dog with bun, plain', s: '1 hot dog', kcal: 240, p: 10, c: 18, f: 14, fib: 0 },
  { id: 'q_corn_dog', cat: 'gas', name: 'Corn dog', s: '1 corn dog', kcal: 195, p: 7, c: 21, f: 9, fib: 1 },
  { id: 'q_jerky', cat: 'gas', name: 'Beef jerky', s: '1 oz', kcal: 80, p: 10, c: 8, f: 1, fib: 0 },
  { id: 'q_honey_bun', cat: 'gas', name: 'Honey bun', s: '1 (3 oz)', kcal: 385, p: 4, c: 41, f: 23, fib: 1 },
  /* Alcohol */
  { id: 'q_beer', cat: 'alcohol', name: 'Beer, regular', s: '12 oz', kcal: 155, p: 2, c: 13, f: 0, fib: 0, k: 'alcohol' },
  { id: 'q_light_beer', cat: 'alcohol', name: 'Beer, light', s: '12 oz', kcal: 105, p: 1, c: 6, f: 0, fib: 0, k: 'alcohol' },
  { id: 'q_margarita', cat: 'alcohol', name: 'Margarita, on the rocks', s: '1 (about 8 oz)', kcal: 300, p: 0, c: 28, f: 0, fib: 0, k: 'alcohol tequila' },
];

/* ---------------------------------------------------------------- meal ideas */
/* min = minutes in total, serves = servings the recipe makes, usd = cost per serving */
export const MEAL_TAGS = {
  quick: 'Quick',
  no_cook: 'No cooking',
  budget: 'Budget',
  batch: 'Batch cook',
  freezer: 'Freezer',
  packable: 'Packable',
  high_protein: 'High protein',
  high_fiber: 'High fiber',
  tex_mex: 'Tex-Mex',
  vegetarian: 'Vegetarian',
  sweet_tooth: 'Sweet tooth',
  make_ahead: 'Make ahead',
  microwave: 'Reheats well',
  weekend: 'Weekend',
  late_night: 'Evening snack',
  pre_workout: 'Before training',
  post_workout: 'After training',
  soda_fix: 'Soda craving',
  salty: 'Salty',
};
export const SALTY_NOTE = 'Over 1,000 mg of sodium. The scale may bump up for a day. That is water, not fat.';
export const SALT_BP = 'High blood pressure? Aim for under 2,300 mg a day.';

export const MEALS = [
  {
    id: 'bf_overnight_oats', slot: 'breakfast', name: 'PB-Banana Overnight Oats', min: 5, serves: 1, kcal: 460, p: 31, c: 56, f: 14, fib: 6, usd: 1,
    tags: ['make_ahead', 'no_cook', 'packable', 'vegetarian', 'budget', 'quick'],
    ing: [
      '1/2 cup (40 g) old-fashioned oats',
      '3/4 cup (170 g) plain nonfat Greek yogurt',
      '1/2 cup 2% milk',
      '1/2 medium banana, sliced',
      '1 Tbsp (16 g) peanut butter',
      'Pinch of cinnamon and salt',
    ],
    steps: [
      'Stir the oats, yogurt, milk, cinnamon and salt together in a lidded jar.',
      'Swirl in the peanut butter and refrigerate at least 4 hours or overnight.',
      'Top with the banana. Eat cold, or microwave 60-90 seconds.',
      'Make 3 jars at a time and add the banana the morning you eat it.',
    ],
    keep: 'Fridge 3 days.',
    why: 'Breakfast is finished before the day starts, with about 30 g of protein.',
  },
  {
    id: 'bf_egg_bean_tacos', slot: 'breakfast', name: 'Egg and Bean Breakfast Tacos', min: 10, serves: 1, kcal: 490, p: 30, c: 37, f: 25, fib: 8, usd: 1.1,
    tags: ['tex_mex', 'vegetarian', 'high_fiber', 'budget', 'quick'],
    ing: [
      '3 large eggs',
      '1/3 cup canned fat-free refried beans',
      '2 corn tortillas (6-inch)',
      '2 Tbsp shredded Mexican cheese',
      '2 Tbsp salsa',
      '1 tsp oil',
    ],
    steps: [
      'Warm the tortillas in a dry skillet, 30 seconds a side, and set aside.',
      'Microwave the beans 45 seconds.',
      'Heat the oil on medium-low and scramble the eggs until fully set.',
      'Spread beans on the tortillas, add eggs, cheese and salsa, and fold.',
    ],
    why: '30 g of protein and fewer calories than a Honey Butter Chicken Biscuit, for about $1.10.',
  },
  {
    id: 'bf_yogurt_bowl', slot: 'breakfast', name: 'Berry Crunch Yogurt Bowl', min: 3, serves: 1, kcal: 385, p: 35, c: 40, f: 11, fib: 5, usd: 1.85,
    tags: ['no_cook', 'packable', 'vegetarian', 'sweet_tooth', 'high_protein', 'budget', 'quick'],
    ing: [
      '1 1/4 cups (283 g) plain nonfat Greek yogurt',
      '3/4 cup frozen strawberries or mixed berries, thawed',
      '1/2 cup plain toasted oat cereal',
      '2 Tbsp (18 g) chopped peanuts',
      '1 tsp honey',
    ],
    steps: [
      'Thaw the berries in the fridge overnight, or microwave 40 seconds.',
      'Spoon the yogurt into a bowl and stir in the berries and their juice.',
      'Top with cereal, peanuts and honey right before eating so it stays crunchy.',
    ],
    why: 'Sweet, crunchy and about 35 g of protein in three minutes.',
  },
  {
    id: 'bf_freezer_burritos', slot: 'breakfast', name: 'Freezer Breakfast Burritos', min: 35, serves: 6, kcal: 515, p: 31, c: 47, f: 22, fib: 5, usd: 1.55,
    tags: ['batch', 'freezer', 'microwave', 'packable', 'tex_mex', 'budget'],
    ing: [
      '12 oz (340 g) 93% lean ground turkey',
      '8 large eggs',
      '1 can (15 oz) black beans, drained and rinsed',
      '1 cup frozen peppers and onions',
      '3/4 cup (84 g) shredded Mexican cheese',
      '1/3 cup salsa',
      '6 burrito-size flour tortillas (10-inch)',
      '2 tsp oil',
      '1 tsp chili powder, salt and pepper',
    ],
    steps: [
      'Brown the turkey with the peppers, onions and chili powder, 7-8 minutes, to 165°F. Stir in the beans and tip into a bowl.',
      'Heat the oil in the same pan and scramble the eggs until fully set. Cool everything 10 minutes so the tortillas do not go soggy.',
      'Divide the filling, cheese and salsa over the tortillas, roll tightly, wrap in foil and bag.',
      'Refrigerate 3 and freeze the rest within 2 hours.',
      'To reheat, take off the foil and wrap in a damp paper towel. Microwave about 90 seconds from the fridge or 3-4 minutes from frozen, turning once, until steaming in the middle (165°F).',
    ],
    keep: 'Fridge 3-4 days. Freezer up to 3 months.',
    why: 'One Sunday session gives six grab-and-go breakfasts, so the drive-thru stops being the easy option.',
  },
  {
    id: 'bf_cottage_toast', slot: 'breakfast', name: 'Banana-Honey Cottage Cheese Toast', min: 5, serves: 1, kcal: 420, p: 32, c: 57, f: 8, fib: 5, usd: 1.35,
    tags: ['vegetarian', 'sweet_tooth', 'budget', 'quick'],
    ing: [
      '2 slices whole-wheat bread',
      '1 cup (226 g) 2% cottage cheese',
      '1/2 medium banana, sliced',
      '1 tsp honey',
      'Cinnamon',
    ],
    steps: [
      'Toast the bread.',
      'Pile half the cottage cheese on each slice.',
      'Top with banana, honey and cinnamon.',
      'Savory version: swap the banana and honey for sliced tomato, black pepper and hot sauce (about 60 kcal less).',
    ],
    why: 'Over 30 g of protein from a tub, a toaster and five minutes.',
  },
  {
    id: 'bf_pb_shake', slot: 'breakfast', name: 'Chocolate PB Banana Shake', min: 4, serves: 1, kcal: 435, p: 31, c: 51, f: 15, fib: 6, usd: 1.15,
    tags: ['no_cook', 'packable', 'vegetarian', 'sweet_tooth', 'post_workout', 'budget', 'quick'],
    ing: [
      '1 cup 2% milk',
      '3/4 cup (170 g) plain nonfat Greek yogurt',
      '1 medium banana, frozen in chunks',
      '1 Tbsp (16 g) peanut butter',
      '1 Tbsp unsweetened cocoa powder',
      'Handful of ice',
    ],
    steps: [
      'Peel and freeze ripe bananas in chunks ahead of time.',
      'Blend everything 45-60 seconds until thick.',
      'Drink it now, or take it to work in a cold bottle and finish it within 2 hours.',
    ],
    why: 'Tastes like dessert and needs no protein powder.',
  },
  {
    id: 'bf_migas', slot: 'breakfast', name: 'Weekend Skillet Migas', min: 15, serves: 1, kcal: 525, p: 30, c: 41, f: 27, fib: 8, usd: 1.45,
    tags: ['weekend', 'tex_mex', 'vegetarian', 'high_fiber', 'budget', 'quick'],
    ing: [
      '2 corn tortillas (6-inch), cut into strips',
      '3 large eggs, beaten',
      '1/2 cup frozen peppers and onions',
      '1/4 cup canned black beans, drained',
      '2 Tbsp shredded Mexican cheese',
      '1/4 cup salsa',
      '1 1/2 tsp oil',
    ],
    steps: [
      'Heat the oil on medium and crisp the tortilla strips, 3-4 minutes.',
      'Add the peppers and onions and cook 3 minutes.',
      'Lower the heat, add the eggs and beans, and fold gently until the eggs are fully set.',
      'Top with cheese and salsa.',
    ],
    why: 'A real weekend breakfast that still fits the day, no restaurant tab.',
  },
  {
    id: 'lu_burrito_bowl', slot: 'lunch', name: 'Chicken Burrito Bowls', min: 35, serves: 4, kcal: 600, p: 52, c: 66, f: 14, fib: 7, usd: 2,
    tags: ['batch', 'microwave', 'packable', 'tex_mex', 'post_workout', 'high_protein', 'budget'],
    ing: [
      '1 1/2 lb (680 g) boneless, skinless chicken breast',
      '1 cup dry long-grain white rice',
      '1 can (15 oz) black beans, drained and rinsed',
      '1 1/2 cups frozen corn',
      '1 cup salsa',
      '1/2 cup (56 g) shredded Mexican cheese',
      '1 Tbsp oil',
      '1 Tbsp chili powder, 1 tsp cumin, 1 tsp garlic powder, salt',
    ],
    steps: [
      'Start the rice with 2 cups of water. Simmer covered 18 minutes, then rest 5.',
      'Dice the chicken, toss with the spices, and cook in the oil on medium-high 7-8 minutes, to 165°F.',
      'Microwave the beans and corn together 2-3 minutes until hot.',
      'Split everything into 4 containers and top with salsa and cheese. Refrigerate within 2 hours.',
      'At work: microwave 2-3 minutes, stirring once.',
    ],
    keep: 'Fridge 3-4 days. Freeze the 4th bowl if you will not eat it by day 4.',
    why: 'Restaurant-bowl protein for a fraction of the price, and four lunches are decided on Sunday.',
  },
  {
    id: 'lu_tuna_wrap', slot: 'lunch', name: 'Crunchy Tuna Wraps and an Apple', min: 8, serves: 1, kcal: 580, p: 37, c: 82, f: 13, fib: 9, usd: 2.45,
    tags: ['no_cook', 'packable', 'high_protein', 'high_fiber', 'quick', 'salty'],
    ing: [
      '1 can (5 oz) light tuna in water, drained',
      '1/4 cup (57 g) plain nonfat Greek yogurt',
      '1 Tbsp light mayo',
      '1 tsp mustard',
      '1/4 cup diced celery or pickle',
      '1 cup shredded cabbage',
      '2 flour tortillas (8-inch)',
      '1 medium apple',
    ],
    steps: [
      'Mix the tuna, yogurt, mayo, mustard and celery. Season with pepper.',
      'Lay the cabbage on the tortillas, add the tuna, and roll tightly.',
      'Pack with an ice pack. Eat the apple on the side.',
    ],
    why: 'Pantry protein for about a dollar a can. Light tuna 2-3 times a week is a sensible ceiling.',
  },
  {
    id: 'lu_turkey_chili', slot: 'lunch', name: 'Big-Batch Turkey and Bean Chili', min: 45, serves: 6, kcal: 440, p: 36, c: 41, f: 17, fib: 11, usd: 2.55,
    tags: ['batch', 'freezer', 'microwave', 'packable', 'tex_mex', 'high_protein', 'high_fiber'],
    ing: [
      '1 1/2 lb (680 g) 93% lean ground turkey',
      '1 large onion, diced',
      '1 green bell pepper, diced',
      '2 cans (15 oz) kidney beans, drained and rinsed',
      '1 can (28 oz) crushed tomatoes',
      '1 can (14.5 oz) diced tomatoes',
      '1 cup frozen corn',
      '3 Tbsp chili powder',
      '1 Tbsp cumin',
      '2 tsp oil',
      '3/4 cup (84 g) shredded Mexican cheese, for topping',
    ],
    steps: [
      'Heat the oil in a big pot. Soften the onion and pepper 5 minutes.',
      'Add the turkey and brown it, breaking it up, 7 minutes.',
      'Stir in the chili powder and cumin for 1 minute, then add the tomatoes, beans, corn and 1 cup of water.',
      'Simmer 25 minutes, stirring now and then.',
      'Portion into 6 and top each with 2 Tbsp of cheese when you eat it.',
    ],
    keep: 'Fridge 3-4 days. Freezer up to 3 months.',
    why: 'High protein and high fiber in one bowl, which is a filling combination for the calories.',
  },
  {
    id: 'lu_lentil_sausage_soup', slot: 'lunch', name: 'Smoky Lentil and Sausage Soup', min: 45, serves: 6, kcal: 450, p: 33, c: 62, f: 9, fib: 13, usd: 1.5,
    tags: ['batch', 'freezer', 'microwave', 'packable', 'high_fiber', 'budget', 'salty'],
    ing: [
      '1 lb (454 g) dry brown lentils, rinsed',
      '13 oz smoked turkey sausage, sliced',
      '2 carrots, diced',
      '2 celery stalks, diced',
      '1 large onion, diced',
      '1 can (14.5 oz) diced tomatoes',
      '10 oz frozen spinach',
      '4 cups reduced-sodium broth plus 4 cups water',
      '1 Tbsp oil',
      '4 cloves garlic, minced',
      '1 Tbsp paprika, 1 tsp cumin',
    ],
    steps: [
      'Brown the sausage in the oil 4 minutes, then scoop it out.',
      'Soften the onion, carrot and celery in the same pot 5 minutes. Stir in the garlic and spices for 1 minute.',
      'Add the lentils, tomatoes and broth. Simmer 25-30 minutes until tender.',
      'Stir in the spinach and sausage and heat 3 minutes. Thin with water if needed.',
    ],
    keep: 'Fridge 3-4 days. Freezer up to 3 months.',
    why: 'Lentils are among the cheapest protein-and-fiber foods in the store.',
  },
  {
    id: 'lu_chicken_salad_sandwich', slot: 'lunch', name: 'Greek-Yogurt Chicken Salad Sandwich', min: 10, serves: 2, kcal: 470, p: 50, c: 47, f: 9, fib: 9, usd: 2,
    tags: ['no_cook', 'packable', 'high_protein', 'high_fiber', 'budget', 'quick'],
    ing: [
      '8 oz (227 g) cooked chicken breast, chopped (leftover or rotisserie, no skin)',
      '1/2 cup (113 g) plain nonfat Greek yogurt',
      '1 Tbsp light mayo',
      '2 tsp mustard',
      '1 celery stalk, diced',
      '1/2 apple, diced',
      '4 slices whole-wheat bread',
      '2 cups baby carrots, for the side',
    ],
    steps: [
      'Mix the yogurt, mayo, mustard, celery and apple. Season with salt and pepper.',
      'Fold in the chicken.',
      'Divide over the bread to make 2 sandwiches. Pack the carrots on the side.',
      'Keep the salad and bread separate until lunch if you are packing for tomorrow.',
    ],
    keep: 'Salad keeps in the fridge 3 days.',
    why: 'Turns leftover chicken into two high-protein desk lunches without cooking.',
  },
  {
    id: 'lu_chicken_broccoli_pasta', slot: 'lunch', name: 'Cheesy Chicken Broccoli Pasta', min: 30, serves: 4, kcal: 585, p: 53, c: 56, f: 19, fib: 10, usd: 1.95,
    tags: ['batch', 'microwave', 'packable', 'post_workout', 'high_protein', 'high_fiber', 'budget'],
    ing: [
      '8 oz (227 g) dry whole-wheat pasta',
      '1 1/4 lb (567 g) boneless, skinless chicken breast, diced',
      '1 1/2 lb (680 g) frozen broccoli',
      '1 cup 2% milk',
      '1 Tbsp cornstarch',
      '1 cup (112 g) shredded cheese',
      '1 Tbsp oil',
      '1 tsp garlic powder, 1 tsp mustard, salt and pepper',
    ],
    steps: [
      'Boil the pasta. Add the broccoli for the last 3 minutes, then drain.',
      'In the same pot, cook the chicken in the oil 7-8 minutes, to 165°F.',
      'Whisk the cornstarch into the cold milk, pour it in, and simmer 1-2 minutes until thick.',
      'Take off the heat. Stir in the cheese, garlic powder and mustard, then the pasta and broccoli.',
    ],
    keep: 'Fridge 3-4 days. Add a splash of milk when reheating.',
    why: 'Comfort food with half a pound of vegetables hidden in every box.',
  },
  {
    id: 'lu_snack_box', slot: 'lunch', name: 'No-Cook Adult Lunch Box', min: 5, serves: 1, kcal: 510, p: 36, c: 58, f: 16, fib: 11, usd: 2.85,
    tags: ['no_cook', 'packable', 'high_protein', 'high_fiber', 'quick', 'salty'],
    ing: [
      '4 oz (113 g) sliced deli turkey',
      '1 string cheese',
      '1 hard-boiled egg',
      '6 whole-wheat woven crackers (28 g)',
      '1 medium apple',
      '1 cup baby carrots',
    ],
    steps: [
      'Boil 6 eggs on Sunday (12 minutes, then cold water). They keep 7 days in the shell, so peel them the day you eat them.',
      'Pack everything in a divided box with an ice pack.',
      'Eat it away from your screen if you can.',
    ],
    why: 'Zero cooking, nothing to reheat, and it beats a vending-machine lunch.',
  },
  {
    id: 'lu_ramen_upgrade', slot: 'lunch', name: 'Upgraded Desk Ramen', min: 8, serves: 1, kcal: 565, p: 37, c: 57, f: 22, fib: 7, usd: 1.55,
    tags: ['microwave', 'packable', 'high_protein', 'budget', 'quick', 'salty'],
    ing: [
      '1 pack (3 oz) instant ramen, half the seasoning packet',
      '1 cup frozen broccoli or mixed vegetables',
      '2 oz (57 g) cooked chicken breast',
      '1 large egg, hard-boiled',
      'Hot sauce or lime',
    ],
    steps: [
      'Put the noodles, vegetables and chicken in a large microwave-safe bowl or container.',
      'Cover with water and microwave 4-5 minutes until the noodles are soft and everything is steaming.',
      'Stir in half the seasoning packet. Throw the rest away.',
      'Top with the halved egg and hot sauce.',
    ],
    why: 'Keeps the 40-cent convenience, adds the protein and vegetables, and cuts a big share of the salt.',
  },
  {
    id: 'di_sheet_pan_fajitas', slot: 'dinner', name: 'Sheet-Pan Chicken Fajitas', min: 25, serves: 4, kcal: 520, p: 48, c: 51, f: 15, fib: 10, usd: 2.5,
    tags: ['batch', 'tex_mex', 'post_workout', 'high_protein', 'high_fiber'],
    ing: [
      '1 1/2 lb (680 g) boneless, skinless chicken breast, thin strips',
      '3 bell peppers, sliced',
      '1 large onion, sliced',
      '2 Tbsp oil',
      '2 Tbsp chili powder, 1 tsp cumin, 1 tsp garlic powder, salt',
      '12 corn tortillas (6-inch)',
      '1/2 cup salsa',
      '1/2 cup (113 g) plain nonfat Greek yogurt, as sour cream',
      '2 limes',
    ],
    steps: [
      'Heat the oven to 425°F while you slice everything.',
      'Toss the chicken, peppers and onion with the oil and spices on a large sheet pan. Spread into one layer.',
      'Roast 14-16 minutes, stirring once, until the chicken reaches 165°F.',
      'Warm the tortillas. Squeeze lime over the pan and serve with salsa and yogurt.',
    ],
    keep: "Fridge 3-4 days. Leftovers make tomorrow's lunch.",
    why: 'Sizzling-platter flavor, one pan to wash, and three tacos each.',
  },
  {
    id: 'di_taco_rice_skillet', slot: 'dinner', name: 'One-Pan Taco Rice Skillet', min: 20, serves: 4, kcal: 570, p: 41, c: 59, f: 19, fib: 7, usd: 2.8,
    tags: ['batch', 'freezer', 'microwave', 'tex_mex', 'high_protein', 'salty'],
    ing: [
      '1 1/4 lb (567 g) 93% lean ground turkey',
      '1 packet (1 oz) taco seasoning',
      '1 1/2 cups dry instant white rice',
      '1 can (15 oz) black beans, drained and rinsed',
      '1 can (10 oz) diced tomatoes with green chiles',
      '1 cup frozen corn',
      '3/4 cup (84 g) shredded Mexican cheese',
      '3 cups shredded cabbage or lettuce, to serve',
    ],
    steps: [
      'Brown the turkey in a large deep skillet, 6-7 minutes, until no pink is left (165°F).',
      'Stir in the seasoning, tomatoes, beans, corn and 1 1/4 cups of water. Bring to a full boil.',
      'Stir in the instant rice, cover, take the pan off the heat, and rest 7 minutes.',
      'Fluff, top with the cheese, and serve over the shredded cabbage for crunch.',
    ],
    keep: 'Fridge 3-4 days. Freezer up to 3 months (without the cabbage).',
    why: 'One pan and four portions, and it reheats well on a night you have no energy.',
  },
  {
    id: 'di_egg_roll_bowl', slot: 'dinner', name: 'Egg Roll in a Bowl', min: 25, serves: 3, kcal: 535, p: 39, c: 48, f: 21, fib: 4, usd: 2.8,
    tags: ['batch', 'high_protein'],
    ing: [
      '1 lb (454 g) 93% lean ground turkey (or lean ground pork)',
      '1 bag (14 oz) coleslaw mix, no dressing',
      '2 large eggs',
      '3/4 cup dry long-grain white rice',
      '3 Tbsp reduced-sodium soy sauce',
      '1 Tbsp sesame oil',
      '3 cloves garlic, 1 tsp ground ginger, chili flakes',
      '1 tsp sugar',
    ],
    steps: [
      'Start the rice with 1 1/2 cups of water. It simmers 18 minutes while you do the rest.',
      'Brown the turkey with the garlic and ginger, 6 minutes, to 165°F.',
      'Add the coleslaw mix, soy sauce and sugar. Cook 4-5 minutes until just wilted.',
      'Push it to one side, scramble the eggs in the space until set, and mix.',
      'Drizzle with the sesame oil and serve over the rice.',
    ],
    keep: 'Fridge 3-4 days.',
    why: 'Takeout taste at home, and the bag of slaw does the chopping.',
  },
  {
    id: 'di_fish_tacos', slot: 'dinner', name: 'Crispy-Edge Fish Tacos with Lime Slaw', min: 20, serves: 2, kcal: 575, p: 50, c: 65, f: 15, fib: 14, usd: 2.85,
    tags: ['tex_mex', 'high_protein', 'high_fiber'],
    ing: [
      '12 oz (340 g) frozen tilapia fillets, thawed and patted dry',
      '1 Tbsp oil',
      '1 Tbsp chili powder, 1/2 tsp garlic powder, salt',
      '6 corn tortillas (6-inch)',
      '3 cups shredded cabbage',
      '1/4 cup (57 g) plain nonfat Greek yogurt',
      '1 Tbsp light mayo',
      '1 lime',
      '1 cup canned black beans, drained, warmed',
      '1/4 cup salsa',
    ],
    steps: [
      'Mix the yogurt, mayo and half the lime juice, toss with the cabbage, and set aside.',
      'Rub the fish with the spices. Sear in hot oil 3-4 minutes a side until it flakes (145°F).',
      'Warm the tortillas and the beans.',
      'Fill the tortillas with fish, slaw and salsa. Squeeze the rest of the lime on top and serve the beans alongside.',
    ],
    why: 'Lean fish makes three loaded tacos plus beans possible in one dinner.',
  },
  {
    id: 'di_chicken_fried_rice', slot: 'dinner', name: 'Better-Than-Takeout Chicken Fried Rice', min: 20, serves: 3, kcal: 605, p: 50, c: 62, f: 16, fib: 5, usd: 1.75,
    tags: ['batch', 'post_workout', 'high_protein', 'budget'],
    ing: [
      '1 lb (454 g) boneless, skinless chicken breast, small dice',
      '3 cups cooked, chilled white rice',
      '3 large eggs',
      '2 1/2 cups (12 oz) frozen mixed vegetables',
      '3 Tbsp reduced-sodium soy sauce',
      '1 Tbsp oil',
      '1 tsp sesame oil',
      '2 cloves garlic, minced',
    ],
    steps: [
      'Heat half the oil on high. Cook the chicken 5-6 minutes, to 165°F, and remove.',
      'Scramble the eggs in the same pan until set, and remove.',
      'Add the rest of the oil, garlic, vegetables and cold rice. Fry 4-5 minutes, pressing it into the pan to crisp.',
      'Return the chicken and eggs, add the soy sauce and sesame oil, and toss 1 minute.',
    ],
    keep: 'Fridge 3-4 days. Chill leftover rice within 2 hours of cooking.',
    why: 'Uses up batch-cooked rice and packs about 50 g of protein per bowl.',
  },
  {
    id: 'di_turkey_pasta', slot: 'dinner', name: 'Turkey Meat Sauce and Pasta', min: 25, serves: 4, kcal: 505, p: 36, c: 59, f: 16, fib: 10, usd: 2.4,
    tags: ['batch', 'freezer', 'microwave', 'high_protein', 'high_fiber'],
    ing: [
      '1 lb (454 g) 93% lean ground turkey',
      '8 oz (227 g) dry whole-wheat spaghetti',
      '1 jar (24 oz) marinara sauce',
      '10 oz frozen chopped spinach',
      '1/4 cup (25 g) grated parmesan',
      '3 cloves garlic, 1 tsp Italian seasoning',
    ],
    steps: [
      'Boil the pasta and drain it, keeping a mug of the water.',
      'Meanwhile brown the turkey with the garlic, 6-7 minutes, to 165°F.',
      'Add the marinara and frozen spinach. Simmer 8 minutes.',
      'Toss with the pasta, loosen with pasta water, and top with parmesan.',
    ],
    keep: 'Fridge 3-4 days. The sauce freezes up to 3 months.',
    why: 'A normal plate of spaghetti, rebuilt so protein and vegetables carry it.',
  },
  {
    id: 'di_pork_chops', slot: 'dinner', name: 'Pan-Seared Pork Chops, Smashed Potatoes and Green Beans', min: 25, serves: 2, kcal: 575, p: 45, c: 54, f: 19, fib: 9, usd: 2.9,
    tags: ['weekend', 'high_protein', 'high_fiber'],
    ing: [
      '2 boneless pork loin chops (6 oz / 170 g each, raw)',
      '1 lb (454 g) small potatoes',
      '12 oz (340 g) frozen green beans',
      '1 Tbsp oil',
      '1 tsp garlic powder, 1 tsp paprika, salt and pepper',
    ],
    steps: [
      'Microwave the potatoes with a splash of water, covered, 7-8 minutes until soft.',
      'Season the chops. Sear in half the oil on medium-high 4-5 minutes a side, to 145°F, then rest 3 minutes.',
      'Flatten the potatoes with a mug, and crisp them in the same pan with the rest of the oil, 5 minutes.',
      'Microwave the green beans 4-5 minutes, season, and serve.',
    ],
    why: 'A full meat-and-potatoes dinner for about $2.90 a plate.',
  },
  {
    id: 'di_smash_burgers', slot: 'dinner', name: 'Smash Burgers and Skillet Wedges', min: 25, serves: 2, kcal: 675, p: 52, c: 62, f: 24, fib: 8, usd: 3.75,
    tags: ['weekend', 'high_protein', 'high_fiber'],
    ing: [
      '12 oz (340 g) 93% lean ground beef',
      '2 whole-wheat hamburger buns',
      '2 slices American cheese',
      '12 oz (340 g) potatoes, cut in thin wedges',
      '2 tsp oil',
      'Lettuce, tomato, onion, pickles',
      'Sauce: 2 Tbsp plain nonfat Greek yogurt',
      'Sauce: 1 Tbsp ketchup',
      'Sauce: 1 tsp mustard',
    ],
    steps: [
      'Microwave the wedges, covered, with a splash of water 5-6 minutes until just tender. Pat dry.',
      'Crisp them in the oil in a hot skillet, 8 minutes, turning once or twice. Salt and set aside.',
      'Shape the beef into 4 loose balls and smash them thin in the same hot pan. Cook 2 minutes.',
      'Flip, add half a slice of cheese to each, and cook 1-2 minutes more, to 160°F.',
      'Stir the sauce together and stack 2 patties per bun with the vegetables.',
    ],
    why: 'A double cheeseburger and wedges for about 500 kcal less than a Big Mac meal with a Coke.',
  },
  {
    id: 'di_chicken_bean_quesadilla', slot: 'dinner', name: 'Chicken and Bean Quesadilla', min: 12, serves: 1, kcal: 595, p: 47, c: 63, f: 17, fib: 7, usd: 2.1,
    tags: ['tex_mex', 'high_protein', 'quick', 'salty'],
    ing: [
      '2 flour tortillas (8-inch)',
      '3 oz (85 g) cooked chicken breast, shredded',
      '1/4 cup canned fat-free refried beans',
      '3 Tbsp (21 g) shredded Mexican cheese',
      'Handful of spinach',
      '1/4 cup salsa',
      '2 Tbsp plain nonfat Greek yogurt',
    ],
    steps: [
      'Spread the beans over half of each tortilla. Add the chicken, spinach and cheese, then fold.',
      'Toast in a dry nonstick skillet on medium, 2-3 minutes a side, until crisp and the cheese melts.',
      'Cut into wedges and serve with salsa and yogurt.',
    ],
    why: 'The 12-minute answer to "let\'s just order something."',
  },
  {
    id: 'sn_choc_yogurt_pudding', slot: 'snack', name: 'Chocolate Yogurt Pudding', min: 3, serves: 1, kcal: 230, p: 19, c: 30, f: 5, fib: 3, usd: 0.9,
    tags: ['no_cook', 'vegetarian', 'sweet_tooth', 'late_night', 'budget', 'quick'],
    ing: [
      '3/4 cup (170 g) plain nonfat Greek yogurt',
      '1 Tbsp unsweetened cocoa powder',
      '2 tsp honey',
      '1 Tbsp semisweet chocolate chips',
      'Pinch of salt, drop of vanilla',
    ],
    steps: [
      'Stir the cocoa, honey, salt and vanilla into the yogurt until smooth, about 1 minute.',
      'Top with the chocolate chips.',
      'Best after 10 minutes in the fridge.',
    ],
    why: 'A great default evening snack: real chocolate, with about 19 g of protein.',
  },
  {
    id: 'sn_cottage_fruit', slot: 'snack', name: 'Cottage Cheese and Pineapple', min: 2, serves: 1, kcal: 190, p: 18, c: 22, f: 4, fib: 1, usd: 1.1,
    tags: ['no_cook', 'packable', 'vegetarian', 'sweet_tooth', 'late_night', 'budget', 'quick'],
    ing: [
      '3/4 cup (170 g) 2% cottage cheese',
      '1/2 cup canned pineapple in juice, drained',
    ],
    steps: [
      'Drain the pineapple.',
      'Spoon it over the cottage cheese.',
      'Add cinnamon or chili-lime seasoning if you like.',
    ],
    why: 'Sweet and salty, slow-digesting protein, two minutes.',
  },
  {
    id: 'sn_popcorn', slot: 'snack', name: 'Big-Bowl Stovetop Popcorn', min: 6, serves: 1, kcal: 220, p: 5, c: 28, f: 11, fib: 5, usd: 0.15,
    tags: ['vegetarian', 'late_night', 'budget', 'quick'],
    ing: [
      '3 Tbsp popcorn kernels (pops to about 5 cups)',
      '2 tsp oil',
      'Salt, chili powder or cinnamon',
    ],
    steps: [
      'Heat the oil and 3 kernels in a lidded pot on medium until they pop.',
      'Add the rest, cover, and shake until the popping slows to 2 seconds apart.',
      'Season and eat from a bowl, not the pot.',
    ],
    why: 'Five cups of crunch for fewer calories than a small bag of chips and a soda.',
  },
  {
    id: 'sn_apple_pb', slot: 'snack', name: 'Apple and Peanut Butter', min: 2, serves: 1, kcal: 190, p: 4, c: 29, f: 9, fib: 5, usd: 0.65,
    tags: ['no_cook', 'packable', 'vegetarian', 'sweet_tooth', 'pre_workout', 'budget', 'quick'],
    ing: [
      '1 medium apple, sliced',
      '1 Tbsp (16 g) peanut butter, measured',
    ],
    steps: [
      'Slice the apple.',
      'Measure 1 level tablespoon of peanut butter. It is easy to scoop double.',
      'Dip and eat.',
    ],
    why: 'The 3 pm desk snack: sweet, crunchy, and nothing to unwrap.',
  },
  {
    id: 'sn_banana_nice_cream', slot: 'snack', name: 'Chocolate Banana Soft Serve', min: 5, serves: 1, kcal: 185, p: 14, c: 34, f: 2, fib: 5, usd: 0.7,
    tags: ['vegetarian', 'sweet_tooth', 'late_night', 'budget', 'quick'],
    ing: [
      '1 medium banana, frozen in chunks',
      '1/2 cup (113 g) plain nonfat Greek yogurt',
      '1 Tbsp unsweetened cocoa powder',
    ],
    steps: [
      'Freeze ripe banana chunks at least 4 hours.',
      'Blend with the yogurt and cocoa until thick and creamy, scraping down the sides.',
      'Eat right away as soft serve, or freeze 30 minutes for scoops.',
    ],
    why: 'Ice-cream texture with no added sugar and about 14 g of protein.',
  },
  {
    id: 'sn_hot_cocoa', slot: 'snack', name: 'Real Hot Cocoa', min: 4, serves: 1, kcal: 165, p: 9, c: 23, f: 6, fib: 2, usd: 0.35,
    tags: ['vegetarian', 'sweet_tooth', 'late_night', 'budget', 'quick'],
    ing: [
      '1 cup 2% milk',
      '1 Tbsp unsweetened cocoa powder',
      '2 tsp sugar',
      'Pinch of salt or cinnamon',
    ],
    steps: [
      'Whisk the cocoa, sugar and salt with a splash of the milk to make a paste.',
      'Add the rest of the milk and microwave 90 seconds, stirring halfway.',
      'Drink it slowly, sitting down, as the last thing before the kitchen closes.',
    ],
    why: 'A warm, sweet full stop to the day. Cocoa has only a trace of caffeine.',
  },
  {
    id: 'sn_diet_soda_float', slot: 'snack', name: 'Diet Root Beer Float', min: 2, serves: 1, kcal: 135, p: 4, c: 22, f: 4, fib: 0, usd: 0.9,
    tags: ['no_cook', 'vegetarian', 'sweet_tooth', 'late_night', 'soda_fix', 'budget', 'quick'],
    ing: [
      '1 can (12 oz) caffeine-free diet root beer, cold',
      '1/2 cup (76 g) light vanilla ice cream',
    ],
    steps: [
      'Scoop the ice cream into a tall glass. Measure it once so you know what 1/2 cup looks like.',
      'Pour the root beer slowly down the side.',
      'Eat it with a spoon, sitting down.',
    ],
    why: 'Covers the soda craving and the sweet craving at once for about the calories of one can of cola.',
  },
  {
    id: 'sn_cinnamon_apple_crisp', slot: 'snack', name: 'Microwave Apple Crisp', min: 6, serves: 1, kcal: 235, p: 8, c: 42, f: 5, fib: 6, usd: 0.85,
    tags: ['microwave', 'vegetarian', 'sweet_tooth', 'late_night', 'budget', 'quick'],
    ing: [
      '1 medium apple, diced',
      '3 Tbsp (15 g) old-fashioned oats',
      '1 tsp butter',
      '1 tsp brown sugar',
      '1/4 cup (57 g) plain nonfat Greek yogurt',
      '1/2 tsp cinnamon, pinch of salt',
    ],
    steps: [
      'Microwave the apple with the cinnamon in a covered mug for 2 minutes.',
      'Mash the butter, brown sugar and oats together and sprinkle on top.',
      'Microwave uncovered 1 more minute. Rest 2 minutes, then top with the yogurt.',
    ],
    why: 'Tastes like pie, and most of the sweetness comes from the apple.',
  },
];

/* ---------------------------------------------------------------- plate and hand method */
export const HAND = {
  plate: 'Half the plate vegetables and some fruit, a quarter protein, a quarter rice, beans, potatoes or tortillas, plus one thumb of fat.',
  portions: [
    { id: 'palm', one: 'palm', many: 'palms', name: 'Palm of protein', kcal: 145, p: 24, means: 'Cooked meat or fish the size and thickness of your palm, or 3 eggs' },
    { id: 'fist', one: 'fist', many: 'fists', name: 'Fist of vegetables', kcal: 25, p: 2, means: 'Any vegetable, raw or cooked' },
    { id: 'cupped', one: 'cupped hand', many: 'cupped hands', name: 'Cupped hand of carbs', kcal: 120, p: 3, means: 'Cooked rice, beans, pasta, potatoes, or fruit' },
    { id: 'thumb', one: 'thumb', many: 'thumbs', name: 'Thumb of fat', kcal: 100, p: 2, means: 'Oil, butter, cheese, nuts or peanut butter' },
  ],
  split: 'Lunch and dinner get about {each} each. Breakfast and the evening snack share the rest.',
  tick: 'Portions about right today? Tick "Ate to plan" and the food log is done.',
};

/* ---------------------------------------------------------------- before and after training */
export const TRAINING_FOOD = {
  before: [
    { if: 'You ate a meal in the last 3 hours', then: 'Nothing needed. Water is enough.' },
    { if: 'Your last meal was more than 3 hours ago', then: 'Have a banana, or an apple with peanut butter, 45 to 90 minutes before.' },
    { if: 'You train right after waking', then: 'Water, plus half a banana if you feel flat.' },
  ],
  after: [
    'Eat your next normal meal within about 2 hours and put protein on it first. No shake needed.',
    'Training late? Eat dinner or your planned snack afterward. On those nights the kitchen closes one hour before lights-out.',
  ],
  water: 'Drink two extra glasses on training days.',
};

/* ---------------------------------------------------------------- small changes that move the numbers */
export const LEVERS = {
  down: [
    { kcal: -100, p: -2, text: 'Half a cup less cooked rice' },
    { kcal: -100, p: -7, text: 'Skip the shredded cheese (1/4 cup)' },
    { kcal: -125, p: 0, text: 'One tablespoon less cooking oil' },
    { kcal: -145, p: -4, text: 'One flour tortilla less' },
    { kcal: -140, p: 0, text: 'A zero-sugar soda instead of a regular can' },
  ],
  up: [
    { kcal: 105, p: 1, text: 'Add a banana' },
    { kcal: 120, p: 8, text: 'Add a glass of 2% milk' },
    { kcal: 190, p: 7, text: 'Add 2 tablespoons of peanut butter' },
    { kcal: 205, p: 4, text: 'Add a cup of cooked rice' },
  ],
  protein: [
    { id: 'q_chicken_breast', text: '4 oz cooked chicken breast' },
    { id: 'q_tuna_can', text: 'A 5 oz can of light tuna' },
    { id: 'q_greek_yogurt', text: '3/4 cup plain nonfat Greek yogurt' },
    { id: 'q_cottage', text: '1/2 cup 2% cottage cheese' },
    { id: 'q_string_cheese', text: 'A string cheese' },
  ],
};

/* ---------------------------------------------------------------- eating out */
export const OUT = {
  rules: [
    'Decide what you will order before you arrive.',
    { s: 'Protein first, a zero-calorie drink, and one fun thing: chips, tortillas, dessert or a drink. Not all four.', x: 1 },
    { s: 'Ask for a box with the food and pack half if the plate is huge.', x: 1 },
    { s: 'Log a rough guess within five minutes, then add 20 percent. Restaurant food hides oil.', x: 1 },
    'One big dinner does not need fixing the next day. Eat your normal breakfast.',
    'Drinking? Sort out your ride, eat first, keep it to one or two, and have water in between.',
  ],
  places: [
    { id: 'texmex', name: 'Tex-Mex', order: 'Chicken fajitas without rice, 3 corn tortillas, half a cup of beans, all the salsa', kcal: 785, p: 73, usual: 'Three cheese enchiladas with rice and beans', usualKcal: 1335, tip: 'Put 10 chips on your plate, then move the basket. Queso is about 120 calories per 1/4 cup.', log: [['q_fajitas', 1], ['q_corn_tortilla', 3], ['q_beans', 1]] },
    { id: 'bbq', name: 'Barbecue', order: '4 oz lean brisket, 4 oz smoked turkey, half a cup of pinto beans, green salad', kcal: 605, p: 72, usual: 'Brisket, a sausage link, potato salad and white bread', usualKcal: 1030, tip: 'Ask for lean brisket and sauce on the side.', log: [['q_brisket_lean', 1], ['q_smoked_turkey', 1], ['q_beans', 1], ['q_salad', 1]] },
    { id: 'chickfila', name: 'Chick-fil-A', order: 'Chicken Sandwich, 8-count Grilled Nuggets, water or a diet drink', kcal: 550, p: 54, usual: 'Sandwich, medium fries, one sauce, medium soda', usualKcal: 1190, tip: 'One packet of sauce is about 140 calories.', log: [['q_cfa_sandwich', 1], ['q_cfa_grilled_nuggets', 1]] },
    { id: 'tacobell', name: 'Taco Bell', order: 'Two Crunchy Tacos and a Bean Burrito', kcal: 700, p: 29, usual: 'Crunchwrap, two tacos and a medium soda', usualKcal: 1080, tip: 'Order it fresco style: salsa instead of cheese and sauce.', log: [['q_tb_crunchy_taco', 2], ['q_tb_bean_burrito', 1]] },
    { id: 'mcdonalds', name: "McDonald's", order: 'McDouble and water. At breakfast, an Egg McMuffin', kcal: 390, p: 22, usual: 'Big Mac meal with a Coke', usualKcal: 1170, tip: 'The Egg McMuffin is 310. Still hungry? Add an apple or yogurt at home.', log: [['q_mcdouble', 1]] },
    { id: 'canes', name: "Raising Cane's", order: 'Three fingers and one sauce, no fries or toast', kcal: 580, p: 39, usual: 'Box Combo without the drink', usualKcal: 1290, tip: 'The sauce is about 190 on its own. Half of it saves 95.', log: [{ name: "Raising Cane's: 3 fingers and a sauce", kcal: 580, p: 39, c: 21, f: 37, fib: 3 }] },
    { id: 'chipotle', name: 'Chipotle', order: 'Chicken bowl with rice, beans, salsa and cheese', kcal: 655, p: 51, usual: 'The same thing in a burrito with queso', usualKcal: 1095, tip: 'The tortilla alone is 320.', log: [['q_chipotle_bowl', 1]] },
    { id: 'pizza', name: 'Pizza night', order: 'A big salad first, then two slices of pepperoni', kcal: 655, p: 28, usual: 'Four slices and a 20 oz soda', usualKcal: 1500, tip: 'Dressing on the side: 2 tablespoons of ranch is 130.', log: [['q_pizza_slice', 2], ['q_salad', 1]] },
    { id: 'gas', name: 'Gas station', order: 'Ready-to-drink protein shake and a banana', kcal: 265, p: 31, usual: 'Honey bun and a 20 oz soda', usualKcal: 625, tip: 'Also good: jerky, two string cheeses and an apple (315 calories, 24 g protein).', log: [['q_protein_shake', 1], ['q_banana', 1]] },
    { id: 'donuts', name: 'Donuts at the office', order: 'One sausage and cheese kolache and a protein shake', kcal: 420, p: 37, usual: 'Two glazed donuts and a 20 oz soda', usualKcal: 750, tip: 'Really want the donut? Have one (255), sit down, enjoy it.', log: [['q_kolache', 1], ['q_protein_shake', 1]] },
  ],
};

/* ---------------------------------------------------------------- grocery guide */
/* usd = store-brand price; e: 1 = estimate, otherwise a price seen online · pd = grams of protein per dollar */
export const STAPLES = [
  {
    name: 'Protein',
    items: [
      { n: 'Dry lentils, 1 lb', usd: 1.7, e: 1, pd: 66, why: 'Cheapest protein in the store, with a lot of fiber.' },
      { n: 'Eggs, 18-count', usd: 2.92, pd: 39, why: 'Breakfast, lunch box or a five-minute dinner.' },
      { n: 'Boneless chicken breast, family pack, per lb', usd: 2.99, pd: 34, why: 'The most protein for the fewest calories. Cook 3 lb at once.', x: 1 },
      { n: 'Plain nonfat Greek yogurt, 32 oz', usd: 2.94, pd: 31, why: 'Breakfast, dessert and sour cream in one tub.' },
      { n: '2% cottage cheese, 24 oz', usd: 2.87, pd: 25, why: 'High-protein snack with no cooking.' },
      { n: 'Canned light tuna, 5 oz', usd: 0.96, pd: 23, why: 'Desk-drawer protein. Two or three cans a week is plenty.' },
      { n: 'Frozen tilapia, 2 lb', usd: 8.87, pd: 21, why: 'Lean, and it cooks in 8 minutes.' },
      { n: 'Pork loin chops, per lb', usd: 5.3, pd: 18, why: 'A change from chicken.' },
      { n: 'Ground turkey, 93% lean, per lb', usd: 5.4, pd: 16, why: 'Chili, burritos and skillets. Compare with frozen rolls, which often cost less.' },
    ],
  },
  {
    name: 'Beans, grains and starches',
    items: [
      { n: 'Canned black or pinto beans, 15 oz', usd: 0.86, pd: 21, why: 'About 8 g of fiber per half cup.' },
      { n: 'Long-grain white rice, 2 lb', usd: 1.77, why: 'Base for bowls and fried rice.' },
      { n: 'Old-fashioned oats, 42 oz', usd: 4, e: 1, why: 'Overnight oats for about $1 a jar.' },
      { n: 'Potatoes, 5 lb', usd: 3.2, e: 1, why: 'Cheap and very filling.' },
      { n: 'Corn tortillas, 30-count', usd: 2.2, e: 1, why: '55 calories each, against 145 for an 8-inch flour one.', x: 1 },
      { n: 'Whole-wheat bread, 20 oz', usd: 1.9, e: 1, why: 'Toast and sandwiches with some fiber.' },
      { n: 'Whole-wheat pasta, 16 oz', usd: 1.4, e: 1, why: 'About twice the fiber of regular pasta.' },
    ],
  },
  {
    name: 'Vegetables and fruit',
    items: [
      { n: 'Frozen broccoli, 32 oz', usd: 2.88, why: 'Ready in 5 minutes and it never goes bad.' },
      { n: 'Frozen green beans, corn or mixed vegetables, 32 oz', usd: 2.8, e: 1, why: 'Keep two bags at all times.' },
      { n: 'Cabbage, 1 head', usd: 1.7, e: 1, why: 'Crunch for tacos and bowls. Lasts two weeks or more.' },
      { n: 'Onions, 3 lb', usd: 2.8, e: 1, why: 'Flavor for every batch meal.' },
      { n: 'Carrots or baby carrots, 1 to 2 lb', usd: 1.6, e: 1, why: 'Crunchy desk snack.' },
      { n: 'Bananas, each', usd: 0.25, e: 1, why: 'Pre-workout, or freeze for soft serve.' },
      { n: 'Apples, 3 lb', usd: 3.8, e: 1, why: 'About 4 g of fiber each.' },
      { n: 'Frozen strawberries, 48 oz', usd: 8, e: 1, why: 'Sweet, for yogurt bowls.' },
    ],
  },
  {
    name: 'Flavor and extras',
    items: [
      { n: 'Salsa, 24 oz', usd: 2.6, e: 1, why: 'About 5 calories a tablespoon.', x: 1 },
      { n: 'Canned tomatoes and tomatoes with green chiles', usd: 1, e: 1, why: 'Chili, soup and skillets.' },
      { n: 'Peanut butter, 40 oz', usd: 4.5, e: 1, why: 'Measure it: 2 tablespoons is 190 calories.', x: 1 },
      { n: 'Unsweetened cocoa, 8 oz', usd: 3.8, e: 1, why: 'Chocolate dessert for about 12 calories a spoon.', x: 1 },
      { n: 'Popcorn kernels, 32 oz', usd: 2.6, e: 1, why: 'Big, crunchy evening snack for pennies.' },
      { n: 'Chili powder, cumin, garlic powder', usd: 1.25, e: 1, why: 'Makes cheap food taste like something you ordered.' },
    ],
  },
];

export const WEEK = {
  about: 'About 2,100 calories a day. Eat a little more or less rice, tortillas and cheese to fit your own number.',
  cook: [
    { when: 'Sunday, 80 minutes', make: 'Freezer burritos (6) and chicken burrito bowls (4)', meals: ['bf_freezer_burritos', 'lu_burrito_bowl'] },
    { when: 'Monday, 20 minutes', make: 'Taco rice skillet (4). Eat it Mon, Tue and Thu, freeze one for Sunday', meals: ['di_taco_rice_skillet'] },
    { when: 'Wednesday, 25 minutes', make: 'Egg roll bowls (3). Eat them Wed, Fri and Sat', meals: ['di_egg_roll_bowl'] },
  ],
  days: [
    { d: 'Mon', eat: [['breakfast', 'bf_freezer_burritos'], ['lunch', 'lu_burrito_bowl'], ['snack', 'sn_apple_pb'], ['dinner', 'di_taco_rice_skillet'], ['evening', 'sn_choc_yogurt_pudding']] },
    { d: 'Tue', eat: [['breakfast', 'bf_freezer_burritos'], ['lunch', 'lu_burrito_bowl'], ['snack', 'sn_apple_pb'], ['dinner', 'di_taco_rice_skillet'], ['evening', 'sn_choc_yogurt_pudding']] },
    { d: 'Wed', eat: [['breakfast', 'bf_freezer_burritos'], ['lunch', 'lu_burrito_bowl'], ['snack', 'sn_cottage_fruit'], ['dinner', 'di_egg_roll_bowl'], ['dinner', 'q_cooked_veg'], ['evening', 'sn_popcorn']] },
    { d: 'Thu', eat: [['breakfast', 'bf_freezer_burritos'], ['lunch', 'lu_burrito_bowl'], ['snack', 'sn_apple_pb'], ['dinner', 'di_taco_rice_skillet'], ['evening', 'sn_choc_yogurt_pudding']] },
    { d: 'Fri', eat: [['breakfast', 'bf_freezer_burritos'], ['lunch', 'lu_tuna_wrap'], ['snack', 'sn_cottage_fruit'], ['dinner', 'di_egg_roll_bowl'], ['dinner', 'q_cooked_veg'], ['evening', 'sn_choc_yogurt_pudding']] },
    { d: 'Sat', eat: [['breakfast', 'bf_egg_bean_tacos'], ['lunch', 'lu_tuna_wrap'], ['snack', 'sn_cottage_fruit'], ['dinner', 'di_egg_roll_bowl'], ['dinner', 'q_cooked_veg'], ['evening', 'sn_choc_yogurt_pudding']] },
    { d: 'Sun', eat: [['breakfast', 'bf_freezer_burritos'], ['lunch', 'di_taco_rice_skillet'], ['snack', 'q_apple'], ['dinner', 'q_fajitas'], ['dinner', 'q_corn_tortilla', 2], ['dinner', 'q_tortilla_chips'], ['evening', 'sn_popcorn']], note: 'Dinner out: Tex-Mex' },
  ],
  notes: [
    'Friday and Saturday wraps use the two burrito-size tortillas left from Sunday. One per wrap, so they are about 85 calories lighter than the recipe.',
    'Burritos: keep three in the fridge, freeze three.',
  ],
};

export const SHOP = [
  {
    id: 'protein',
    name: 'Meat, eggs, fish',
    items: [
      { n: 'Boneless, skinless chicken breast, family pack', buy: '2 lb', usd: 5.98 },
      { n: 'Ground turkey, 93% lean', buy: '3 lb', usd: 16.2 },
      { n: 'Eggs, 18-count', buy: '1', usd: 2.92 },
      { n: 'Light tuna in water, 5 oz can', buy: '2', usd: 1.92 },
    ],
  },
  {
    id: 'dairy',
    name: 'Dairy',
    items: [
      { n: 'Plain nonfat Greek yogurt, 32 oz tub', buy: '2', usd: 5.88 },
      { n: '2% cottage cheese, 24 oz tub', buy: '1', usd: 2.87 },
      { n: 'Shredded Mexican cheese, 16 oz', buy: '1', usd: 3.48 },
    ],
  },
  {
    id: 'produce',
    name: 'Fruit and vegetables',
    items: [
      { n: 'Apples, 3 lb bag', buy: '1', usd: 3.8, e: 1 },
      { n: 'Bananas', buy: '2', usd: 0.5, e: 1 },
      { n: 'Green cabbage, 1 head', buy: '1', usd: 1.7, e: 1 },
      { n: 'Coleslaw mix, 14 oz bag', buy: '1', usd: 1.8, e: 1 },
      { n: 'Celery, 1 bunch', buy: '1', usd: 1.7, e: 1 },
      { n: 'Garlic, 1 head', buy: '1', usd: 0.6, e: 1 },
    ],
  },
  {
    id: 'frozen',
    name: 'Frozen',
    items: [
      { n: 'Frozen broccoli, 32 oz', buy: '1', usd: 2.88 },
      { n: 'Frozen corn, 32 oz', buy: '1', usd: 2.8, e: 1 },
      { n: 'Frozen peppers and onions, 14 oz', buy: '1', usd: 1.7, e: 1 },
    ],
  },
  {
    id: 'cans',
    name: 'Cans, beans, tortillas',
    items: [
      { n: 'Black beans, 15 oz can', buy: '3', usd: 2.58 },
      { n: 'Fat-free refried beans, 16 oz can', buy: '1', usd: 1.2, e: 1 },
      { n: 'Diced tomatoes with green chiles, 10 oz can', buy: '1', usd: 1, e: 1 },
      { n: 'Salsa, 24 oz jar', buy: '1', usd: 2.6, e: 1 },
      { n: 'Pineapple in juice, 20 oz can', buy: '1', usd: 1.5, e: 1 },
      { n: 'Burrito-size flour tortillas, 8-count', buy: '1', usd: 2.12 },
      { n: 'Corn tortillas, 30-count', buy: '1', usd: 2.2, e: 1 },
    ],
  },
  {
    id: 'pantry',
    name: 'Pantry basics (lasts for weeks)',
    items: [
      { n: 'Long-grain white rice, 2 lb', buy: '1', usd: 1.77 },
      { n: 'Instant white rice, 28 oz', buy: '1', usd: 3, e: 1 },
      { n: 'Peanut butter, 40 oz', buy: '1', usd: 4.5, e: 1 },
      { n: 'Popcorn kernels, 32 oz', buy: '1', usd: 2.6, e: 1 },
      { n: 'Canola oil, 48 fl oz', buy: '1', usd: 4, e: 1 },
      { n: 'Unsweetened cocoa, 8 oz', buy: '1', usd: 3.8, e: 1 },
      { n: 'Semisweet chocolate chips, 12 oz', buy: '1', usd: 3, e: 1 },
      { n: 'Honey, 12 oz', buy: '1', usd: 3.5, e: 1 },
      { n: 'Light mayo, 30 oz', buy: '1', usd: 3.6, e: 1 },
      { n: 'Mustard, 20 oz', buy: '1', usd: 1, e: 1 },
      { n: 'Reduced-sodium soy sauce, 15 oz', buy: '1', usd: 2, e: 1 },
      { n: 'Sesame oil, 5 fl oz', buy: '1', usd: 2.9, e: 1 },
      { n: 'Chili powder', buy: '1', usd: 1.25, e: 1 },
      { n: 'Cumin', buy: '1', usd: 1.25, e: 1 },
      { n: 'Garlic powder', buy: '1', usd: 1.25, e: 1 },
      { n: 'Taco seasoning, 1 oz packet', buy: '1', usd: 0.6, e: 1 },
    ],
  },
];
export const SHOP_NOTE = 'Fresh items cost about ${week} a week. The pantry basics add about ${pantry} once and last for weeks.';

export const SAVINGS = [
  'Shop by protein per dollar: lentils, eggs, family-pack chicken and yogurt beat most meat.',
  'Swap half the ground turkey in chili, tacos or burritos for an extra can of beans. It saves about $1.80 a batch and adds fiber.',
  'Buy the family pack, split it into 1 lb bags and freeze it.',
  'Buy the store brand. Oats, beans, yogurt and frozen vegetables taste the same.',
  'Read the small unit price on the shelf tag, not the big number.',
  'Cook twice, eat all week. A $12 combo costs about as much as five batch-cooked lunches.',
  'Keep two emergency meals in the freezer. They are cheaper than delivery on a bad night.',
  'Never shop hungry, and go with a list. Store pickup helps if the snack aisle gets you.',
  'Most states do not tax plain groceries, but many tax soda and candy.',
  'Skipping soda is the one diet change that pays you.',
];
export const LOW_MONEY = 'Money tight this month? Call or text 2-1-1. It is free and helps you find food nearby.';

/* ---------------------------------------------------------------- cravings */
export const SWAPS = [
  {
    id: 'soda',
    name: 'Soda',
    icon: 'soda',
    items: [
      { text: 'Zero-sugar soda over lots of ice', kcal: 0, p: 0, food: 'q_diet_soda', note: 'Caffeine-free after {caffeine}' },
      { text: 'Sparkling water, ice, squeezed lime', kcal: 5, p: 0, food: 'q_water' },
      { text: 'Diet root beer float', kcal: 135, p: 4, meal: 'sn_diet_soda_float', note: 'Soda and dessert in one glass' },
    ],
  },
  {
    id: 'chocolate',
    name: 'Chocolate',
    icon: 'cookie',
    items: [
      { text: 'Real hot cocoa', kcal: 165, p: 9, meal: 'sn_hot_cocoa' },
      { text: 'Chocolate banana soft serve', kcal: 185, p: 14, meal: 'sn_banana_nice_cream' },
      { text: 'Chocolate yogurt pudding', kcal: 230, p: 19, meal: 'sn_choc_yogurt_pudding' },
    ],
  },
  {
    id: 'pastry',
    name: 'Candy or pastry',
    icon: 'cookie',
    items: [
      { text: 'One cup of frozen grapes', kcal: 105, p: 1, c: 27, f: 0, fib: 1 },
      { text: 'Microwave apple crisp', kcal: 235, p: 8, meal: 'sn_cinnamon_apple_crisp' },
      { text: 'Two small cookies on a plate with a glass of milk', kcal: 260, p: 9, c: 30, f: 12, fib: 1 },
    ],
  },
  {
    id: 'icecream',
    name: 'Ice cream',
    icon: 'cone',
    items: [
      { text: 'Half a cup of light ice cream in a small bowl', kcal: 135, p: 4, c: 22, f: 4, fib: 0 },
      { text: 'Chocolate banana soft serve', kcal: 185, p: 14, meal: 'sn_banana_nice_cream' },
    ],
  },
  {
    id: 'salty',
    name: 'Salty and crunchy',
    icon: 'bowl',
    items: [
      { text: 'A cup of baby carrots with salsa', kcal: 50, p: 1, c: 11, f: 0, fib: 4 },
      { text: 'Air-popped popcorn, 3 cups', kcal: 95, p: 3, food: 'q_popcorn' },
      { text: 'Big bowl of stovetop popcorn', kcal: 220, p: 5, meal: 'sn_popcorn' },
    ],
  },
];
/** Real hunger after the kitchen has closed: one of these, at the table. */
export const SHORT_LIST = [
  { text: '3/4 cup plain Greek yogurt', kcal: 100, p: 17, food: 'q_greek_yogurt' },
  { text: '1/2 cup cottage cheese', kcal: 90, p: 12, food: 'q_cottage' },
  { text: 'One boiled egg and a string cheese', kcal: 150, p: 13, c: 1, f: 10, fib: 0 },
  { text: 'A glass of 2% milk', kcal: 120, p: 8, food: 'q_milk' },
];

export const SODA = {
  unit: '1 = a 12 oz can of regular soda, sweet tea, lemonade or sports drink. A 20 oz bottle counts as 2, a 16 oz energy drink as 2.',
  /* share = part of the weekly baseline that is allowed; null = no limit */
  weeks: [
    { share: null, title: 'Just count', say: 'Drink what you normally drink and log it. No changes yet.' },
    { share: 0.5, title: 'Cut it in half', say: 'Swap every second soda for a zero-sugar one, ice cold.' },
    { share: 0.25, title: 'Pick your moments', say: 'Choose which meals get a real soda this week. The rest are zero-sugar or sparkling.' },
    { share: 0.1, title: 'Weekends only', say: 'One or two regular sodas this week. Buy single cans, not packs.' },
    { share: 0, title: 'One on purpose', say: 'One regular soda a week, if you want it. Sit down and enjoy it.' },
  ],
  step2: 'Next step, if you like: trade zero-sugar soda for sparkling water, one can at a time. Aim for one diet soda a day or less.',
  caffeine: 'Headache or fog when you cut back? That is usually caffeine, not sugar. Have a small coffee or a zero-sugar cola before {caffeine} and step down by a quarter each week.',
  over: "Over this week's number. Noted, nothing lost. The next drink is a zero-sugar one.",
  log: [
    { id: 'soda_12', name: 'Regular soda', s: '12 oz can', kcal: 140, p: 0, c: 39, f: 0, fib: 0, soda: 1, caf: 34 },
    { id: 'soda_20', name: 'Regular soda', s: '20 oz bottle', kcal: 240, p: 0, c: 65, f: 0, fib: 0, soda: 2, caf: 57 },
  ],
};

export const EVENING = {
  plan: [
    { id: 'dinner', from: 'close', at: -135, title: 'Real dinner', say: 'Protein, vegetables, carbs. A small dinner now turns into a raid at 10 pm.' },
    { id: 'snack', from: 'close', at: -60, title: 'Planned snack opens', say: 'Plate it and sit down.' },
    { id: 'last', from: 'close', at: -15, title: 'Last call', say: 'Anything you still want, have it now, on a plate.' },
    { id: 'close', from: 'close', at: 0, title: 'Kitchen closed', say: 'Lights off in there, teeth brushed, water filled.' },
    { id: 'shower', from: 'bed', at: -90, title: 'Warm shower, dim lights', say: 'Ten warm minutes help you fall asleep sooner.' },
    { id: 'screens', from: 'bed', at: -30, title: 'Screens down', say: 'Phone on the charger, away from the bed.' },
    { id: 'bed', from: 'bed', at: 0, title: 'Lights out', say: 'Good night. Tomorrow starts now.' },
  ],
  setup: [
    'Make two puddings on Sunday and Wednesday so the good choice is ready first.',
    'Move sweets and chips to a high shelf or out of the house.',
    'Put fruit and zero-sugar drinks at eye level.',
    'Buy single servings of the foods you find hard to stop.',
  ],
};

export const IF_THEN = [
  { if: 'it is {close}', then: 'I turn off the kitchen light and brush my teeth' },
  { if: 'I walk into the kitchen after {close}', then: 'I drink a glass of water and open the craving timer' },
  { if: 'I am truly hungry after {close}', then: 'I have one thing from the short list, at the table' },
  { if: 'I want something sweet with my show', then: 'I eat the pudding I already made' },
  { if: 'I want a soda at the store', then: 'I buy one cold can and walk past the 12-packs' },
  { if: 'I get home starving', then: 'I eat yogurt or an apple first, then cook' },
  { if: 'I had a rough day', then: 'I walk or shower for 10 minutes before I decide about food' },
  { if: 'someone offers me dessert', then: 'I share it or skip it, and I decide before it arrives' },
];

export const SOS = {
  button: 'Craving?',
  opening: 'Good catch. You opened this before the pantry. Give me ten minutes.',
  seconds: 600,
  types: [
    { id: 'soda', name: 'Soda', icon: 'soda' },
    { id: 'chocolate', name: 'Chocolate', icon: 'cookie' },
    { id: 'pastry', name: 'Candy or pastry', icon: 'cookie' },
    { id: 'icecream', name: 'Ice cream', icon: 'cone' },
    { id: 'salty', name: 'Salty or crunchy', icon: 'bowl' },
    { id: 'meal', name: 'A real meal', icon: 'fuel' },
    { id: 'unsure', name: 'Not sure', icon: 'more' },
  ],
  reasons: [
    { id: 'hungry', name: 'Hungry', icon: 'fuel' },
    { id: 'bored', name: 'Bored', icon: 'clock' },
    { id: 'stressed', name: 'Stressed', icon: 'bolt' },
    { id: 'tired', name: 'Tired', icon: 'moon' },
    { id: 'show', name: 'Watching something', icon: 'eye' },
    { id: 'offered', name: 'Saw it, or was offered', icon: 'cookie' },
    { id: 'unsure', name: 'Not sure', icon: 'more' },
  ],
  hungryOpen: 'That is hunger, not a craving. Eat your next planned meal or snack now. No timer needed.',
  hungryClosed: 'Real hunger counts. Pick one thing from the short list, sit at the table, and call it a night.',
  ride: 'Cravings climb, peak and fade. You do not have to fight it or feed it. Just stay busy until the timer ends.',
  acts: [
    { id: 'walk', name: 'Take a walk', text: 'Around the block, or laps in the house if it is dark or stormy', icon: 'walk' },
    { id: 'breathe', name: 'Slow breathing', text: 'Two short breaths in, one long breath out', icon: 'wave' },
    { id: 'puzzle', name: 'Block puzzle', text: 'Tetris-style games crowd out the picture of the food', icon: 'puzzle' },
    { id: 'wash', name: 'Shower or teeth', text: 'A warm shower, or brush your teeth', icon: 'drop' },
    { id: 'job', name: 'One small job', text: "Dishes, laundry, tomorrow's lunch", icon: 'check' },
    { id: 'talk', name: 'Talk to someone', text: 'Text or call', icon: 'phone' },
  ],
  prompts: [
    { at: 0, say: 'Drink a glass of cold water first. Then start.' },
    { at: 60, say: 'You do not have to win. Just stay busy.' },
    { at: 120, say: 'Where do you feel it? Mouth, stomach, chest? Just notice it.' },
    { at: 300, say: 'Halfway. It may be rising. That is allowed. You are still not acting on it.' },
    { at: 480, say: 'Two minutes left. Picture yourself tomorrow morning, glad about tonight.' },
    { at: 600, say: 'Done. Ten minutes ago this felt urgent.' },
  ],
  lower: 'Down from {before} to {after}. You did that.',
  same: 'Still strong. That happens. You have good options.',
  swapDone: 'Plate it, sit down, no phone if you can. Logged for you.',
  purpose: {
    title: 'Have it, on purpose',
    say: 'This is a choice, not a slip.',
    steps: ['Pick your portion now and put the rest away first.', 'Use a plate or a glass. Sit down.', 'Eat it slowly enough to enjoy it.', 'Log it. A guess is fine.'],
  },
  passed: ['That one is done. Each time gets a little easier.', 'Craving came, craving went. Nice work.', 'You just practiced the exact skill this whole plan is built on.'],
  ate: [
    'Logged. One snack does not change a week. Your next meal is normal, no skipping.',
    'Thanks for being honest with the log. That matters more than being perfect.',
    'Okay. Water, teeth, bed on time. That is a good finish.',
  ],
  insight: 'Most of your cravings hit around {hour} when you feel {reason}. A planned snack 30 minutes earlier often heads them off.',
};

/* ---------------------------------------------------------------- water and heat */
export const WATER = {
  counts: 'Water, sparkling water, zero-sugar drinks and unsweetened tea count. Milk, coffee and food help too; the goal already allows for them.',
  schedule: ['One or two glasses before coffee', 'Refill at your mid-morning break', 'With lunch', 'With your afternoon snack', 'With dinner'],
  evening: 'Finish most of it two to three hours before bed so you sleep through.',
  tooMuch: 'Clear urine all day, bloating or a headache after a lot of water? Slow down. Never more than 5 glasses in one hour.',
  color: 'Pale yellow means you are on track. Dark yellow means drink a glass now.',
};
/* Heat index = how hot it feels in the shade. Full sun adds up to 10-15°F (about 6-8°C). */
export const HEAT = {
  levels: [
    { id: 'ok', f: 'Below 80°F', c: 'below 27°C', title: 'Go', say: 'Good walking weather.' },
    { id: 'warm', f: '80 to 89°F', c: '27 to 32°C', title: 'Go, with water', say: 'A glass every 20 minutes, shade where you can.' },
    { id: 'hot', f: '90 to 102°F', c: '32 to 39°C', title: 'Keep it short', say: 'Only before about 9 am or after sunset: shade, water, easy pace, 30 minutes at most. Or walk inside.' },
    { id: 'danger', f: '103°F and up', c: '39°C and up', title: 'Indoors', say: 'Walk inside, or go early tomorrow.' },
  ],
  hot: 'High of 90°F (32°C) or more: two extra glasses. Had to be outside longer than 30 minutes at 100°F (38°C) or more? Four.',
  adjust: 'The first week or two of real heat is the hardest. Cut outdoor time in half until your body adjusts.',
  stop: 'Dizzy, sick to your stomach, cramping, or goosebumps in the heat: stop, find shade or AC, drink, cool your neck.',
  call: 'Confusion, slurred speech, fainting, or hot skin with strange behavior is heat stroke. Call 911 and cool the person with water and ice.',
  storm: 'Thunder? Go inside and wait 30 minutes after the last one.',
};
export const INDOOR = [
  { text: 'Laps at an indoor mall', min: 30 },
  { text: 'Laps around a big grocery store before you shop', min: 15 },
  { text: 'March in place or walk the house during a show', min: 10 },
  { text: 'Up and down the stairs at an easy pace', min: 10 },
  { text: 'A free walk-at-home video', min: 20 },
];

/* ---------------------------------------------------------------- sleep, energy, stress */
export const SLEEP = {
  light: [
    { t: 'Morning', s: 'Get outside for 5 to 10 minutes within an hour of waking. Still dark? Turn on every light and go out at lunch.' },
    { t: 'Evening', s: 'From kitchen close, lamps instead of ceiling lights and a dimmer phone.' },
    { t: 'Night', s: 'Dark, quiet and cool. A fan is enough for most nights.' },
  ],
  winddown: [
    { from: 'close', at: 0, text: 'Kitchen closed, teeth brushed' },
    { from: 'bed', at: -90, text: 'Warm shower, about 10 minutes' },
    { from: 'bed', at: -60, text: 'Set out tomorrow: clothes, lunch, water bottle' },
    { from: 'bed', at: -30, text: 'Phone on its charger, away from the bed. Stretch, read or breathe' },
    { from: 'bed', at: 0, text: 'Lights out' },
  ],
  caffeine: 'Last normal coffee or cola by {caffeine}, about 9 hours before bed. Energy drinks and strong pre-workouts are for mornings only.',
  caffeineMax: 'Stay under 400 mg a day in total. A 12 oz coffee has about 140 mg, a can of cola about 35.',
  late: 'That one may show up at bedtime. Next one before {caffeine}.',
  awake: 'Still awake after about 20 minutes? Get up, keep the lights low, do something dull, and go back when you are sleepy. Do not check the clock.',
  worry: "Mind racing? Write tomorrow's first step on paper. That is enough for tonight.",
  badNight: 'Keep your normal wake time, get morning light, take the easy workout or a walk, and stop caffeine at {caffeine}. Expect to feel hungrier today. It is the short night, not you.',
  steady: 'Same lights-out and wake time every day, give or take 30 minutes, weekends too. Aim for 7 to 8 hours.',
  doctor: 'Loud snoring, gasping awake, or sleepy most days even after 7 hours? Tell a doctor. Untreated sleep apnea can cause low energy and low sex drive, and it is treatable.',
};
export const SLUMP = {
  steps: [
    { id: 'move', text: 'Stand up and walk for 5 minutes, outside if you can.' },
    { id: 'water', text: 'Drink a full glass of water.' },
    { id: 'snack', text: 'Have your afternoon snack: fruit plus protein. Skip the vending machine.' },
    { id: 'nap', text: 'At home? Nap 10 to 20 minutes, before 3 pm, with an alarm.' },
    { id: 'caffeine', text: 'Coffee is fine, but only before {caffeine}.' },
  ],
  prevent: [
    'Walk 10 minutes after lunch.',
    'Eat lunch with a palm or more of protein and some fiber. Very large lunches make the slump worse.',
    'Stand and move for 2 minutes every 45 minutes.',
    'Do your hardest work before lunch and save email for the slump.',
  ],
  low: 'Low energy for three weeks in a row? Check bedtime, caffeine and whether you are eating enough. If those look fine, book a check-up and ask about sleep apnea, iron, thyroid and blood sugar.',
};
export const STRESS = [
  { id: 'sigh', name: 'Two in, one out', min: 5, icon: 'wave', steps: ['Breathe in through your nose.', 'Take a second short sip of air on top.', 'Let it all out slowly through your mouth.', 'Repeat for 5 minutes.'], why: 'Five minutes a day lifted mood in a month-long trial.' },
  { id: 'walk', name: 'Ten-minute walk, no phone', min: 10, icon: 'walk', steps: ['Leave the phone in your pocket or at home.', 'Walk at any pace.', 'Name five things you can see on the way.'], why: 'Works for stress and for cravings.' },
  { id: 'list', name: 'Brain dump', min: 3, icon: 'edit', steps: ['Write everything on your mind.', 'Circle one thing you can do tomorrow.', 'Close the notebook.'], why: 'Unfinished tasks stop circling once they are on paper.' },
  { id: 'person', name: 'Talk to someone', min: 10, icon: 'phone', steps: ['Call or text one person.', 'You do not need a reason.'], why: 'Company is the oldest stress tool there is.' },
];
export const STRESS_HELP = 'Feeling down or hopeless most days for two weeks deserves real help. Talk to a doctor. In a crisis call or text 988, any time (outside the US: your local emergency number).';

export const LIBIDO = {
  title: 'Sex drive: what actually helps',
  intro: 'There is no trick here. Sex drive mostly follows sleep, fitness, stress and enough food. The plan you are already on covers all four.',
  points: [
    { t: 'Sleep 7 to 8 hours', s: "In a small study, a week of 5-hour nights lowered young men's daytime testosterone by 10 to 15 percent." },
    { t: 'Lose fat slowly', s: 'Losing extra weight helps most when someone starts well above a healthy weight. Closer to it, expect a modest change.' },
    { t: 'Keep moving', s: 'Regular cardio improved erection quality across 11 trials. Walks and circuits count. Exercise does not raise resting testosterone in healthy men, and it does not need to.' },
    { t: 'Do not under-eat', s: 'Dieting too hard can lower sex drive. If yours drops for two weeks, take a week at maintenance. It usually comes back.' },
    { t: 'Go easy on alcohol', s: 'At most one drink a day for women, two for men, and less is better. More costs sleep quality and performance the same night.' },
    { t: 'Optional: pelvic floor set', s: 'The short pelvic floor routine in your training plan may help erections. Studies are mixed, so treat it as a bonus.' },
    { t: 'Skip the pills', s: "Testosterone boosters and gas-station 'male enhancement' pills are not worth it. The FDA keeps finding hidden prescription drugs in them." },
  ],
  doctor: 'Trouble with erections that keeps happening, pain during sex, or low desire for 2 to 3 months is worth a visit. It can be an early sign of heart, blood sugar, hormone, mood or medicine issues, and doctors hear it every day.',
  expect: 'Better energy often comes within weeks. Sex drive tends to follow sleep and stress more than the scale.',
};

export const EXTRAS = {
  creatine: {
    title: 'Creatine (optional)',
    say: '3 to 5 g of plain creatine monohydrate a day, any time, no loading. It may help a little with strength. It is not a fat burner, it costs extra, and the plan works without it.',
    expect: 'Expect about 0.5 to 1 kg (1 to 2 lb) of water weight. Weight checks pause for 14 days after you start.',
    avoid: 'Kidney disease, or medicine that affects your kidneys? Ask your doctor first. Skip it while pregnant or breastfeeding. Tell your doctor you take it before a blood test.',
  },
  powder: 'Protein powder is not needed. Yogurt, eggs, chicken and tuna get you there. Use it only if it is cheaper or easier for you.',
  skip: ['Fat burners', 'Testosterone boosters', 'Detoxes', 'Greens powders'],
};

/* ---------------------------------------------------------------- habits */
/* week = roll-out week in which the habit starts */
export const HABITS = [
  { id: 'log', name: 'Weigh and log', icon: 'scale', week: 1, done: 'Weighed in, plus 3 food entries or "Ate to plan"', min: 'One entry of any kind', if: 'the coffee maker is on', then: 'I step on the scale' },
  { id: 'walk', name: 'Walk', icon: 'walk', week: 1, done: "This week's steps or walk minutes", min: '10 minutes', if: 'I finish lunch', then: 'I walk for 10 minutes' },
  { id: 'water', name: 'Water', icon: 'drop', week: 1, done: "Today's water goal", min: 'Within two glasses of it', if: 'I sit down at my desk', then: 'I fill my bottle' },
  { id: 'soda', name: 'Soda plan', icon: 'soda', week: 2, done: "No regular soda, or still within this week's number", min: 'Logged honestly, even if over', if: 'I want a soda', then: 'I open a cold zero-sugar one' },
  { id: 'protein', name: 'Protein', icon: 'egg', week: 3, done: 'Within 10 g of the goal', min: 'Protein at three meals', if: 'I make a plate', then: 'the protein goes on first' },
  { id: 'kitchen', name: 'Kitchen closed', icon: 'lock', week: 4, done: 'Nothing with calories after {close}. One short-list snack is fine', min: 'Used the craving timer before eating', if: 'it is {close}', then: 'I turn off the kitchen light and brush my teeth' },
  { id: 'lights_out', name: 'Lights out on time', icon: 'bed', week: 5, done: 'In bed, lights out, within 30 minutes of {bed}', min: 'Phone out of bed', if: 'it is {screens}', then: 'my phone goes on its charger' },
];
/** Same habits when calorie and weight numbers are hidden (state.health.flags.ed). Soda limits and kitchen closing are left out on purpose. */
export const HABITS_CALM = {
  log: { name: 'Check in', icon: 'check', done: 'Ticked at least one plate today', if: 'I sit down to eat', then: 'I tick the plate' },
  protein: { name: 'Protein at meals', done: 'Some protein at each main meal' },
};
/** Walk minutes that count as done, by program week. */
export const WALK_MIN = [
  { from: 1, min: 10 },
  { from: 2, min: 15 },
  { from: 5, min: 20 },
  { from: 9, min: 25 },
  { from: 17, min: 30 },
];
/** New habits arrive one at a time. A week with fewer than 4 good days is repeated. */
export const ROLLOUT = [
  { title: 'Just show up', say: 'Three small things this week: log it, walk, and drink your water.' },
  { title: 'Swap the soda', say: 'New this week: every second soda becomes a zero-sugar one.' },
  { title: 'Protein first', say: 'New this week: {protein} g of protein a day. Start with 30 g at breakfast.' },
  { title: 'Close the kitchen', say: 'New this week: the kitchen closes at {close}. Your planned snack comes before that.' },
  { title: 'Bedtime on purpose', say: 'Last one: lights out by {bed}, give or take 30 minutes.' },
  { title: 'Settle in', say: 'Nothing new. Repeat last week. This is where habits start to stick.' },
];
export const ROLLOUT_REPEAT = 'Same habits one more week. That is how you make it last.';

export const STREAK = {
  shieldsPerWeek: 2,
  rule: 'A good day is most of your habits done, or the minimum: 10 minutes of movement plus one log entry.',
  shield: 'Shield used. Your streak is safe. That is what they are for.',
  never: 'Yesterday is done. Today only needs the minimum: 10 minutes and one log.',
  paused: 'Your {n}-day run is paused. Two good days out of the next three bring it back.',
  fresh: 'Best run: {n} days. That one is on the board for good. A new run starts today.',
  frozen: 'Streak frozen. It waits for you.',
};

export const MODES = {
  rough: { name: 'Rough day', icon: 'bolt', sub: 'Shrink today to the minimum', say: 'Today is a minimum day. Two small things, and it still counts.', done: 'That is a good day. The rest can wait.' },
  ate: { name: 'I ate more than planned', icon: 'cookie', sub: 'What to do next', say: 'It happens. Next meal is normal. No skipping, no extra cardio. The scale may jump for two or three days, mostly water.' },
  sick: { name: 'I am sick', icon: 'bed', sub: 'Freeze the streak, eat at maintenance', say: 'Rest is the plan. Fluids, easy food, sleep. Everything waits for you.' },
  travel: { name: 'I am traveling', icon: 'walk', sub: 'Three simple goals', say: 'Travel mode. Three things: protein, a walk, water.' },
  reset: { name: 'Reset week', icon: 'refresh', sub: 'Only log and walk count', say: 'This week is a reset: log, walk, two short workouts, food at maintenance. Then we build back up.' },
};
export const SICK_BACK = 'No training with a fever. Wait 48 hours after it is gone. Chest pain or trouble breathing: get medical help.';
export const WELCOME_BACK = 'Welcome back. Nothing was lost. Start with one log and a 10-minute walk.';

/* ---------------------------------------------------------------- weekly check-in */
export const REVIEW = {
  rate: 'How did this week go?',
  worked: 'What worked that you want to repeat?',
  blocked: 'What got in the way?',
  focus: 'One thing to focus on next week',
  plan: 'What could trip you up, and what is the plan?',
  waist: 'A tape tells fat loss apart from water. If you can, take it before you go on.',
  tape: 'Tape level at the top of your hip bones, about belly-button height. Snug, not tight, after a normal breath out. Take it twice and average.',
  blockers: [
    { id: 'time', name: 'Time', tip: 'Pick three short-workout days in advance and cook one batch on Sunday.' },
    { id: 'tired', name: 'Tired', tip: 'Move lights-out 15 minutes earlier and take one day at maintenance.' },
    { id: 'stress', name: 'Stress', tip: 'Put the 5-minute breathing on two evenings.' },
    { id: 'social', name: 'Social plans', tip: 'Choose your order before you go. See Eating out.' },
    { id: 'home', name: 'Food at home', tip: 'Move it, or buy single servings this week.' },
    { id: 'weather', name: 'Weather', tip: 'Use indoor laps or a walk-at-home video.' },
    { id: 'forgot', name: 'Forgot', tip: 'Tie the reminder to a moment, not a time: after coffee, after lunch.' },
    { id: 'sick', name: 'Sick', tip: 'Rest. The streak is frozen, and you eat at maintenance.' },
    { id: 'nothing', name: 'Nothing', tip: 'Keep everything the same.' },
  ],
  after: 'Next week: {focus}. If {if}, then {then}.',
};

/** What the app says after a two-week weight check. Keys match evaluate() in the logic file. */
export const ADJUST = {
  need_data: 'Not enough weigh-ins to judge yet. Step on the scale at least 3 mornings this week and we will look again.',
  paused: 'This stretch was not typical, so the scale is noisy. Your targets stay the same this time.',
  too_fast: 'You are losing faster than planned. Eat {n} more calories a day. Keeping muscle matters more than speed.',
  too_fast_again: 'You are still losing more than 1% a week after eating more. Eat at maintenance, and see a clinician if you are not doing this on purpose.',
  slightly_fast: 'Good progress, a little quick. Add {n} calories a day, ideally around your workouts.',
  strength_dropping: 'The weight is coming off, but your strength is slipping. Add {n} calories a day and protect your sleep.',
  strength_dropping_hold: 'Strength is slipping and the scale is slow. That is usually short sleep, stress or low protein, so nothing gets cut this time. Fix those first.',
  on_track: 'On track. Change nothing. Boring weeks like this are how it works.',
  fix_habit_first: 'The scale is slow, but the log has gaps too. No calorie cut. Pick one habit to tighten this week and we will check again.',
  recomposition: 'The scale is flat but your waist is down. That is fat leaving while muscle holds or grows. Change nothing.',
  maintenance_break: 'Two slow checks in a row at your lowest target. Take two weeks at maintenance: eat more, train well, then we restart.',
  add_steps: 'Progress has slowed. Add {steps} steps a day, about 10 minutes of walking. Food stays the same.',
  accept_slower: 'This is the lowest calorie target the app will set, on purpose. Keep going at this pace. Slower still gets there.',
  trim_food: 'Progress has slowed and you already walk plenty. Trim about {n} calories a day. Easiest place: half a cup less rice or one tortilla less.',
};

export const PLATEAU = [
  { t: 'Confirm it', s: 'Two checks in a row, 3 or more weigh-ins a week, waist flat. Otherwise it is noise.' },
  { t: 'Honest week', s: 'Log everything for 7 days: cooking oil, drinks, sauces, bites, weekends.' },
  { t: 'Walk more', s: 'Add 1,000 steps a day, up to 10,000.' },
  { t: 'Trim a little', s: 'Take off 100 to 150 calories, never below the floor.' },
  { t: 'Take a break', s: 'Two weeks at maintenance, then restart with fresh numbers.' },
  { t: 'Get checked', s: 'Still stuck after all that, or very tired and cold? Book a visit and ask about thyroid, medicines and sleep.' },
];

export const PHASE = {
  day3: 'The first drop is mostly water and stored carbs. Enjoy it, but do not count on that speed.',
  day10: 'Things usually slow down about now. That is normal, not a stall. Nothing changes before week 4.',
  recharge: 'Recharge week. Eat at maintenance and keep your protein, steps and bedtime. This is part of the plan, not a cheat week.',
  rechargeEnd: 'Back to your normal target tomorrow. The scale may show a little extra food and water. It fades within about a week.',
  event: 'Three days at maintenance so you feel strong and full of energy. No last-minute crash diet, no skipping water. You already did the work.',
  goal: 'You are at your goal weight. The plan now holds you here.',
  passed: 'Your date has passed, so the plan holds your weight for now.',
  hold: 'Holding. Keep the habits, loosen the tracking.',
  build: 'Building. A little above maintenance, and train hard.',
  ramp: 'Coming back up to maintenance, 150 calories more each week.',
  sick: 'Eating at maintenance while you recover.',
  reset: 'Reset week: food at maintenance.',
};
export const AT_GOAL = [
  { id: 'hold', name: 'Hold here', say: 'Keep the habits, loosen the tracking. Most people do best with a small daily routine they never stop.' },
  { id: 'build', name: 'Build muscle slowly', say: 'Eat 150 to 250 calories above maintenance and train hard. Aim to gain no more than 0.2 kg (half a pound) a week.' },
  { id: 'cut', name: 'Lean out more', say: 'Take at least 4 weeks at maintenance first, then set a new goal and date in Me.' },
];

/* ---------------------------------------------------------------- safety */
export const SAFETY = {
  todo: 'A few health questions come first, so the numbers are safe for you. It takes a minute.',
  medical: 'Please check with a clinician before using calorie or protein targets. Until then the app hides both numbers. Ever told to limit fluids? Follow that limit, not the water goal here. Habits still count.',
  calm: 'Calories and weight are hidden. We use the plate method instead.',
  help: 'If food feels out of control, the National Alliance for Eating Disorders helpline is 866-662-1235, weekdays 9 am to 7 pm Eastern. In a crisis, call or text 988 (outside the US: your local emergency number).',
  offer: 'This sounds hard, and it is common. A clinician can help, and so can the helpline below. We can hide the calorie numbers if that helps.',
  meds: 'On daily medicine? Ask your doctor or pharmacist whether losing weight or training changes your dose, especially for blood pressure or blood sugar. If you take insulin or pills that lower blood sugar: shaky, sweaty, confused or suddenly starving means 15 g of fast sugar now (half a cup of juice or regular soda), at any hour. Check again after 15 minutes. The kitchen rule, the soda plan and the craving timer do not apply then.',
  lowSugar: 'Diabetes medicine? Shaky, sweaty or confused is low blood sugar, not a craving. Have juice or regular soda now and check your sugar.',
  floor: 'The app never sets a target below {floor} calories, unless your body uses less than that: then it holds you at maintenance. It never plans to lose more than 0.7% of your weight a week, and never tells you to earn food with exercise.',
  soon: [
    'Losing more than 1% a week for 3 weeks when you are eating enough',
    'Low energy, low mood or low sex drive that lasts 8 to 12 weeks despite sleep and enough food',
    'Heart racing, dizziness on standing, or feeling cold all the time',
  ],
  checkup: 'No check-up in the last two years? Ask for blood pressure, blood sugar (A1c), cholesterol and a blood count.',
};

/* ---------------------------------------------------------------- daily tips */
/* when: shown only on matching days · x: 1 = mentions calories or weight (left out when numbers are hidden) */
export const TIPS = [
  { id: 'nutrition_01', tag: 'nutrition', text: 'Track protein first. If only one number is right today, make it that one. It protects your muscle while you lose fat.', x: 1 },
  { id: 'nutrition_02', tag: 'nutrition', text: 'One palm of cooked chicken, fish or lean meat is about 24 g of protein. Put one or two palms on every plate.', x: 1 },
  { id: 'nutrition_03', tag: 'nutrition', text: 'Aim for 30 g of protein at breakfast. In a small trial, a high-protein breakfast cut high-fat snacking that evening.', x: 1 },
  { id: 'nutrition_04', tag: 'nutrition', text: 'Build the plate in this order: protein, vegetables, then rice or tortillas. You fill up before the calories do.', x: 1 },
  { id: 'nutrition_05', tag: 'nutrition', text: 'Measure your cooking oil for one week. One tablespoon is about 125 calories, and a free pour can easily be two.', x: 1 },
  { id: 'nutrition_06', tag: 'nutrition', text: 'Your fiber goal is {fiber} g. Half a cup of beans has about 8 g, an apple 4 g, a cup of cooked broccoli 5 g.', x: 1 },
  { id: 'nutrition_07', tag: 'nutrition', text: 'Raise fiber by about 5 g a week, not all at once, and drink water with it. Your gut needs time to catch up.' },
  { id: 'nutrition_08', tag: 'nutrition', text: 'Rinse canned beans under the tap. In lab tests, draining and rinsing removed roughly 20 to 40 percent of the sodium.' },
  { id: 'nutrition_09', tag: 'nutrition', text: 'Frozen vegetables count just as much as fresh. In most comparisons the vitamins are similar, and they never rot in the drawer.' },
  { id: 'nutrition_10', tag: 'nutrition', text: 'Cook once, eat six times. A pot of turkey chili costs about $2.55 a bowl and freezes well.', when: 'sunday' },
  { id: 'nutrition_11', tag: 'nutrition', text: 'Most people under-log without noticing. Write down the sauce, the drink and the bites you take while cooking.', x: 1 },
  { id: 'nutrition_12', tag: 'nutrition', text: 'Do not eat back exercise calories. Your target already includes your workouts and walks.', when: 'training_day', x: 1 },
  { id: 'nutrition_13', tag: 'nutrition', text: 'A 500-calorie gap Monday to Friday adds up to 2,500. Two big weekend days can erase it, so plan Saturday before it starts.', when: 'friday', x: 1 },
  { id: 'nutrition_14', tag: 'nutrition', text: 'Eating out? Ask for a box with the food and pack half before your first bite.', x: 1 },
  { id: 'nutrition_15', tag: 'nutrition', text: 'At Tex-Mex, put 10 chips on your own plate, then move the basket. Fajitas with corn tortillas are your best order.', x: 1 },
  { id: 'nutrition_16', tag: 'nutrition', text: 'Cooked chicken, rice and chili keep 3 to 4 days in the fridge. Freeze whatever you will not eat by then.', when: 'sunday' },
  { id: 'nutrition_17', tag: 'nutrition', text: 'Going out for dinner? Do not starve all day for it. Eat protein at breakfast and lunch so you arrive hungry, not desperate.', x: 1 },
  { id: 'cravings_01', tag: 'cravings', text: 'A craving is a wave, not an order. Start the 10-minute timer and do something with your hands or feet before you decide.', x: 1 },
  { id: 'cravings_02', tag: 'cravings', text: 'In a lab study, a brisk 15-minute walk lowered the urge for sugary snacks. Try the walk before the pantry.', x: 1 },
  { id: 'cravings_03', tag: 'cravings', text: "Decide on tonight's snack before dinner. A planned snack is part of the diet. Unplanned ones are how nights get away from you.", x: 1 },
  { id: 'cravings_04', tag: 'cravings', text: "One 20 oz Coke has 65 g of added sugar. The American Heart Association's daily limit is 36 g for men and 25 g for women.", when: 'week_2', x: 1 },
  { id: 'cravings_05', tag: 'cravings', text: 'Swap one 20 oz soda for a zero-sugar one and you save about 240 calories without touching your dinner.', when: 'week_2', x: 1 },
  { id: 'cravings_06', tag: 'cravings', text: 'Want a soda? Buy one cold can, not a 12-pack. What is not in the house is easy to skip at 10 pm.', x: 1 },
  { id: 'cravings_07', tag: 'cravings', text: 'Cold, fizzy and sweet are three separate wants. Try ice-cold sparkling water with lime. It covers two of them.' },
  { id: 'cravings_08', tag: 'cravings', text: 'Put tempting food somewhere annoying, like a high shelf or the garage. Extra distance tends to cut how much people eat.', x: 1 },
  { id: 'cravings_09', tag: 'cravings', text: 'Would a plate of chicken and vegetables sound good right now? Then you are hungry, so eat. If only ice cream will do, it is a craving.', x: 1 },
  { id: 'cravings_10', tag: 'cravings', text: 'If you eat it, plate it, sit down and enjoy it. Then log it and move on. One snack has never ruined a week.', x: 1 },
  { id: 'cravings_11', tag: 'cravings', text: 'Cravings for foods you cut back on tend to shrink over a few months. It really does get easier.', x: 1 },
  { id: 'sleep_01', tag: 'sleep', text: 'Make {caffeine} your last call for caffeine. In pooled studies, a normal coffee had to be almost 9 hours before bed to avoid cutting into sleep.' },
  { id: 'sleep_02', tag: 'sleep', text: 'A 16 oz energy drink has about 160 mg of caffeine. If you have one, have it in the morning.' },
  { id: 'sleep_03', tag: 'sleep', text: 'Keep lights-out within 30 minutes of the same time, weekends too. A steady schedule matters along with total hours.', when: 'friday' },
  { id: 'sleep_04', tag: 'sleep', text: 'Take a warm shower 1 to 2 hours before bed. In pooled studies it helped people fall asleep about 10 minutes faster.' },
  { id: 'sleep_05', tag: 'sleep', text: 'In a small study, dieters allowed 5.5 hours in bed lost 55 percent less fat than when they had 8.5. Protect your 7 to 8.', x: 1 },
  { id: 'sleep_06', tag: 'sleep', text: 'Bright mornings and dim evenings help set your body clock. Lower the lights when the kitchen closes.', x: 1 },
  { id: 'sleep_07', tag: 'sleep', text: 'Step outside soon after you wake, even for 5 to 10 minutes. Daylight is far brighter than any room.' },
  { id: 'sleep_08', tag: 'sleep', text: 'Still awake after about 20 minutes? Get up, sit somewhere dim, and go back when you feel sleepy.' },
  { id: 'sleep_09', tag: 'sleep', text: 'Afternoon crash? A 10 to 20 minute nap before 3 pm beats another coffee. Set an alarm so you do not wake up groggy.' },
  { id: 'mindset_01', tag: 'mindset', text: 'Missing one day does not undo a habit. Just avoid missing two in a row. Do the 10-minute version today.', when: 'after_missed_day' },
  { id: 'mindset_02', tag: 'mindset', text: 'In studies, new habits took about two months on average to feel automatic. If week 3 still feels like work, that is normal.', when: 'week_3' },
  { id: 'mindset_03', tag: 'mindset', text: 'Use if-then plans: if it is {close}, then I brush my teeth. Plans in that form beat good intentions in study after study.', x: 1 },
  { id: 'mindset_04', tag: 'mindset', text: 'Judge the 7-day average, never one weigh-in. Salt, carbs and a late dinner can move the scale overnight without any fat.', x: 1 },
  { id: 'mindset_05', tag: 'mindset', text: 'Weight tends to be highest around Sunday and Monday and drift down during the week. It is a rhythm, not a failure.', when: 'monday', x: 1 },
  { id: 'mindset_06', tag: 'mindset', text: 'Tie a new habit to something you already do. Coffee maker on, then step on the scale.', x: 1 },
  { id: 'mindset_07', tag: 'mindset', text: 'After a slip, talk to yourself like you would to a friend. In one study, people who did that ate less afterward, not more.' },
  { id: 'mindset_08', tag: 'mindset', text: 'No motivation today? Shrink the task instead of skipping it. A 10-minute walk and one logged meal is a win.' },
  { id: 'mindset_09', tag: 'mindset', text: 'Measure your waist, not just your weight. If your waist shrinks while the scale stalls, the plan is working.', x: 1 },
  { id: 'mindset_10', tag: 'mindset', text: 'Every promise you keep to yourself is practice for feeling confident in your body, whatever the scale says.', x: 1 },
  { id: 'mindset_11', tag: 'mindset', text: 'People really do start stronger on a new week, so use it. Your next meal works as a fresh start too.', when: 'monday' },
  { id: 'training_01', tag: 'training', text: 'Lifting tells your body to keep muscle while you lose fat. If you only have time for one thing, do the strength session.', when: 'training_day', x: 1 },
  { id: 'training_02', tag: 'training', text: 'Write down every rep. One more rep than last week is how bodyweight training keeps building muscle.', when: 'training_day' },
  { id: 'training_03', tag: 'training', text: 'Train on the same days at the same time. A fixed slot means one less decision when you are tired.' },
  { id: 'training_04', tag: 'training', text: 'Late dinner on a training day? Have a banana or an apple with peanut butter 45 to 90 minutes before you start.', when: 'training_day' },
  { id: 'training_05', tag: 'training', text: 'You do not need a shake within 30 minutes. Hitting your protein for the whole day matters far more than the timing.', when: 'training_day', x: 1 },
  { id: 'training_06', tag: 'training', text: 'Mild soreness a day or two after training is normal. Sharp or joint pain is not. Stop that move and swap it.', when: 'training_day' },
  { id: 'training_07', tag: 'training', text: 'Only 10 minutes? Do the short session. It keeps the habit alive, and it beats the perfect workout you skipped.' },
  { id: 'movement_01', tag: 'movement', text: 'Walk 10 minutes after lunch. Light walking after a meal softens the blood sugar rise, and it helps the 3 pm slump too.' },
  { id: 'movement_02', tag: 'movement', text: 'In a large review, 7,000 steps a day was linked to a 47 percent lower risk of early death than 2,000. You do not need 10,000.' },
  { id: 'movement_03', tag: 'movement', text: 'Take calls on your feet. Two 15-minute calls spent walking is roughly 3,000 steps.' },
  { id: 'movement_04', tag: 'movement', text: 'Too hot or stormy outside? Laps around an indoor mall or a big store count just as much.', when: 'hot_day' },
  { id: 'movement_05', tag: 'movement', text: 'Set a timer for every 45 minutes at your desk. Stand up, refill your water and walk for two minutes.' },
  { id: 'movement_06', tag: 'movement', text: 'Scale stuck? Add 15 minutes of walking before you cut any food. It is easier to keep up.', x: 1 },
  { id: 'hydration_01', tag: 'hydration', text: "Drink a glass or two of water when you wake up. It is the easiest part of the day's goal." },
  { id: 'hydration_02', tag: 'hydration', text: 'High of 90°F or more today? Add two glasses. Outdoors in the heat, drink about a glass every 20 minutes.', when: 'hot_day' },
  { id: 'hydration_03', tag: 'hydration', text: 'Check the color. Pale yellow means you are on track. Dark yellow means drink a glass now.' },
  { id: 'hydration_04', tag: 'hydration', text: 'Feeling flat at 3 pm? Drink a full glass of water and walk for five minutes before you reach for sugar.', x: 1 },
  { id: 'hydration_05', tag: 'hydration', text: 'More water is not always better. Stay under 5 glasses in any one hour, even in the heat.', when: 'hot_day' },
  { id: 'posture_01', tag: 'posture', text: 'Set the top of your screen at or just below eye level. If you use a laptop, stack it on books and add a keyboard.' },
  { id: 'posture_02', tag: 'posture', text: 'Your best posture is your next one. Change position every 30 to 45 minutes instead of trying to sit perfectly.' },
  { id: 'posture_03', tag: 'posture', text: 'At the end of each meeting, squeeze your shoulder blades together 10 times, slowly. It takes 30 seconds.' },
  { id: 'posture_04', tag: 'posture', text: 'Raise your phone to your eyes instead of dropping your head to your phone. Your neck does less work.' },
];
