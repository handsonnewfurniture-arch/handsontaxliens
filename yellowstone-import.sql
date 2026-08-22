-- Import Yellowstone County Delinquent Tax Data
-- Generated: 2026-08-22T01:24:49.069Z

BEGIN;

-- Insert Yellowstone County
INSERT INTO counties (
  id,
  state,
  county_name,
  auction_type,
  max_interest_rate,
  redemption_period_months,
  population,
  treasurer_url,
  notes,
  last_scraped_at
) VALUES (
  'yellowstone-mt-1787361889069',
  'MT',
  'Yellowstone',
  'tax_lien',
  12.00,
  36,
  161000,
  'https://www.yellowstonecountymt.gov/gis/index.asp',
  'Data from 2023 delinquent tax list - 97 properties with $163,862.67 total delinquent',
  NOW()
) ON CONFLICT (state, county_name) DO UPDATE SET
  last_scraped_at = NOW(),
  notes = EXCLUDED.notes;

-- Get the actual county ID (in case it already exists)
DO $$
DECLARE
  actual_county_id UUID;
BEGIN
  SELECT id INTO actual_county_id FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

  -- Insert Auction
  INSERT INTO auctions (
    id,
    county_id,
    auction_date,
    total_parcels,
    status,
    notes
  ) VALUES (
    'yellowstone-2023-auction-1787361889069',
    actual_county_id,
    '2023-12-31',
    97,
    'completed',
    'Delinquent tax list from 2023 - properties available for purchase'
  );

END $$;


-- Property 1: 4TH AVENUE MEAT MARKET INC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A00607',
  '4TH AVENUE MEAT MARKET INC (Tax Code: A00607)',
  224,
  12.00,
  5,
  18,
  15,
  12,
  8,
  7,
  65,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 2: 4TH AVENUE MEAT MARKET INC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A00607',
  '4TH AVENUE MEAT MARKET INC (Tax Code: A00607)',
  5668,
  12.00,
  20,
  18,
  15,
  12,
  8,
  7,
  80,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 3: SARKEN, VERNE L
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01171',
  'SARKEN, VERNE L (Tax Code: A01171)',
  868,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 4: TREVATHAN, JAMES M
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01373',
  'TREVATHAN, JAMES M (Tax Code: A01373)',
  1087,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 5: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A03470',
  'BRADY, SEAN (Tax Code: A03470)',
  947,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 6: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A03470',
  'BRADY, SEAN (Tax Code: A03470)',
  42,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 7: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A12080',
  'BRADY, SEAN (Tax Code: A12080)',
  1065,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 8: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A12080',
  'BRADY, SEAN (Tax Code: A12080)',
  41,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 9: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A12081',
  'BRADY, SEAN (Tax Code: A12081)',
  33,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 10: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A12081',
  'BRADY, SEAN (Tax Code: A12081)',
  798,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 11: DAMBROSIA FOOD, LLP
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A14553',
  'DAMBROSIA FOOD, LLP (Tax Code: A14553)',
  4207,
  12.00,
  15,
  12,
  15,
  12,
  8,
  7,
  69,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 12: THE BRADY FAMILY FOUNDATION
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A14660',
  'THE BRADY FAMILY FOUNDATION (Tax Code: A14660)',
  1659,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 13: FRAZIER, KENNETH G & ROBERT E
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A14664',
  'FRAZIER, KENNETH G & ROBERT E (Tax Code: A14664)',
  1486,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 14: BRADY, SEAN D
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A14734',
  'BRADY, SEAN D (Tax Code: A14734)',
  44,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 15: BRADY, SEAN D
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A14734',
  'BRADY, SEAN D (Tax Code: A14734)',
  960,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 16: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A15763',
  'BRADY, SEAN (Tax Code: A15763)',
  56,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 17: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A15763',
  'BRADY, SEAN (Tax Code: A15763)',
  1256,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 18: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17700',
  'BRADY, SEAN (Tax Code: A17700)',
  48,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 19: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17700',
  'BRADY, SEAN (Tax Code: A17700)',
  999,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 20: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17919',
  'BRADY, SEAN (Tax Code: A17919)',
  762,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 21: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17919',
  'BRADY, SEAN (Tax Code: A17919)',
  35,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 22: NEW WEST CONSTRUCTION INC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A18448A',
  'NEW WEST CONSTRUCTION INC (Tax Code: A18448A)',
  117,
  12.00,
  5,
  18,
  15,
  12,
  8,
  7,
  65,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 23: DYNAMIC PROPERTY GROUP LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A20254',
  'DYNAMIC PROPERTY GROUP LLC (Tax Code: A20254)',
  150,
  12.00,
  5,
  20,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 24: DYNAMIC PROPERTY GROUP LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A20254',
  'DYNAMIC PROPERTY GROUP LLC (Tax Code: A20254)',
  3697,
  12.00,
  15,
  20,
  15,
  12,
  8,
  7,
  77,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 25: MITZEL, BURT A
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A20892',
  'MITZEL, BURT A (Tax Code: A20892)',
  2732,
  12.00,
  15,
  10,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 26: MITZEL, BURT A
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A20892',
  'MITZEL, BURT A (Tax Code: A20892)',
  110,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 27: MITZEL, BURT A
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A20893',
  'MITZEL, BURT A (Tax Code: A20893)',
  2634,
  12.00,
  15,
  10,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 28: MITZEL, BURT A
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A20893',
  'MITZEL, BURT A (Tax Code: A20893)',
  110,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 29: PROPERTY OWNERS ASSOCIATION RACQUET CLUB
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A24350A',
  'PROPERTY OWNERS ASSOCIATION RACQUET CLUB (Tax Code: A24350A)',
  245,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 30: TRYAN, SHARYN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A25224',
  'TRYAN, SHARYN (Tax Code: A25224)',
  629,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 31: TRYAN, SHARYN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A25224',
  'TRYAN, SHARYN (Tax Code: A25224)',
  31,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 32: FALCON RIDGE LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A36547',
  'FALCON RIDGE LLC (Tax Code: A36547)',
  920,
  12.00,
  5,
  20,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 33: ONSTAD, PATRICK
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A00561',
  'ONSTAD, PATRICK (Tax Code: A00561)',
  2105,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 34: 4TH AVENUE MEAT MARKET INC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A00607',
  '4TH AVENUE MEAT MARKET INC (Tax Code: A00607)',
  11298,
  12.00,
  25,
  18,
  15,
  12,
  8,
  7,
  85,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 35: KEUTLA, VILAVONG
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01096',
  'KEUTLA, VILAVONG (Tax Code: A01096)',
  459,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 36: SARKEN, VERNE L
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01171',
  'SARKEN, VERNE L (Tax Code: A01171)',
  832,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 37: MURNION, KIM
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01314',
  'MURNION, KIM (Tax Code: A01314)',
  1006,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 38: TREVATHAN, JAMES M
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01373',
  'TREVATHAN, JAMES M (Tax Code: A01373)',
  1012,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 39: BRAWLEY, CHUCK & KAREN R
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01388',
  'BRAWLEY, CHUCK & KAREN R (Tax Code: A01388)',
  1158,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 40: MIDDLETON, JAMES M
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01393',
  'MIDDLETON, JAMES M (Tax Code: A01393)',
  1832,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 41: RAMIREZ, JULI
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01464',
  'RAMIREZ, JULI (Tax Code: A01464)',
  995,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 42: MORENO, JUSTINO
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01517',
  'MORENO, JUSTINO (Tax Code: A01517)',
  924,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 43: GREYN, DARYL D
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01615',
  'GREYN, DARYL D (Tax Code: A01615)',
  850,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 44: SMITH, MARTY ELIZABETH & ZACH DEVEN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A01940',
  'SMITH, MARTY ELIZABETH & ZACH DEVEN (Tax Code: A01940)',
  1702,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 45: TURLEY, GREGORY F
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A02204L',
  'TURLEY, GREGORY F (Tax Code: A02204L)',
  1781,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 46: LANTZ, SCOTT A
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A03144',
  'LANTZ, SCOTT A (Tax Code: A03144)',
  2418,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 47: SCOTT HICKS LIVING TRUST
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A03354',
  'SCOTT HICKS LIVING TRUST (Tax Code: A03354)',
  1460,
  12.00,
  10,
  15,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 48: VIPRELLA ENTERPRISES LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A03432',
  'VIPRELLA ENTERPRISES LLC (Tax Code: A03432)',
  836,
  12.00,
  5,
  20,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 49: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A03470',
  'BRADY, SEAN (Tax Code: A03470)',
  1891,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 50: FREEDOM MORTGAGE
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A03977B',
  'FREEDOM MORTGAGE (Tax Code: A03977B)',
  896,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 51: SIEVERTSEN, ANDREW G
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A04015',
  'SIEVERTSEN, ANDREW G (Tax Code: A04015)',
  886,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 52: BELL, HELEN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A05028',
  'BELL, HELEN (Tax Code: A05028)',
  2335,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 53: SULLIVAN, HOLLY BARBARA
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A05931',
  'SULLIVAN, HOLLY BARBARA (Tax Code: A05931)',
  1622,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 54: HILARIO, MARK & CHUCK
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A06931',
  'HILARIO, MARK & CHUCK (Tax Code: A06931)',
  380,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 55: HILARIO, MARK & CHUCK
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A06931',
  'HILARIO, MARK & CHUCK (Tax Code: A06931)',
  595,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 56: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A12080',
  'BRADY, SEAN (Tax Code: A12080)',
  2019,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 57: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A12081',
  'BRADY, SEAN (Tax Code: A12081)',
  1535,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 58: MORGAN 1 ENTERPRISES, LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A12624',
  'MORGAN 1 ENTERPRISES, LLC (Tax Code: A12624)',
  11589,
  12.00,
  25,
  20,
  15,
  12,
  8,
  7,
  87,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 59: SNEDIGAR, GORDON LEE & KARLA JO
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A13374',
  'SNEDIGAR, GORDON LEE & KARLA JO (Tax Code: A13374)',
  1291,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 60: PRICE, CARL R
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A14124',
  'PRICE, CARL R (Tax Code: A14124)',
  318,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 61: THE BRADY FAMILY FOUNDATION
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A14660',
  'THE BRADY FAMILY FOUNDATION (Tax Code: A14660)',
  1619,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 62: FRAZIER, KENNETH G & ROBERT E
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A14664',
  'FRAZIER, KENNETH G & ROBERT E (Tax Code: A14664)',
  1440,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 63: KEUTLA, VILAVONG
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A14668',
  'KEUTLA, VILAVONG (Tax Code: A14668)',
  323,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 64: BRADY, SEAN D
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A14734',
  'BRADY, SEAN D (Tax Code: A14734)',
  1920,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 65: BQ VISIONARY HOLDINGS LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A15012',
  'BQ VISIONARY HOLDINGS LLC (Tax Code: A15012)',
  1854,
  12.00,
  10,
  20,
  15,
  12,
  8,
  7,
  72,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 66: HIGGINS, DANE R
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A15146',
  'HIGGINS, DANE R (Tax Code: A15146)',
  1259,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 67: BELL, GARD
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A15358',
  'BELL, GARD (Tax Code: A15358)',
  1923,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 68: SCOTT HICKS LIVING TRUST
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A15657',
  'SCOTT HICKS LIVING TRUST (Tax Code: A15657)',
  1238,
  12.00,
  10,
  15,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 69: DEROECK, ROBERT W II
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A15670',
  'DEROECK, ROBERT W II (Tax Code: A15670)',
  2816,
  12.00,
  15,
  10,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 70: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A15763',
  'BRADY, SEAN (Tax Code: A15763)',
  2468,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 71: ALBERT, MARTIN M &
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17134',
  'ALBERT, MARTIN M & (Tax Code: A17134)',
  1100,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 72: MCCARTHY, CLARANCE WAYNE
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17357Q',
  'MCCARTHY, CLARANCE WAYNE (Tax Code: A17357Q)',
  1503,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 73: EVANS, JILL F
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17510',
  'EVANS, JILL F (Tax Code: A17510)',
  2304,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 74: BELL, GARD & HELEN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17649',
  'BELL, GARD & HELEN (Tax Code: A17649)',
  2379,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 75: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17700',
  'BRADY, SEAN (Tax Code: A17700)',
  1989,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 76: GARCIA, ARMANDA &
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17833',
  'GARCIA, ARMANDA & (Tax Code: A17833)',
  1528,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 77: BRADY, SEAN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A17919',
  'BRADY, SEAN (Tax Code: A17919)',
  1527,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 78: STANTON, KELLY M
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A18108',
  'STANTON, KELLY M (Tax Code: A18108)',
  1141,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 79: 6 BELLS LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A18763',
  '6 BELLS LLC (Tax Code: A18763)',
  1689,
  12.00,
  10,
  20,
  15,
  12,
  8,
  7,
  72,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 80: MOSIER, DONALD R
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A19355B',
  'MOSIER, DONALD R (Tax Code: A19355B)',
  629,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 81: DYNAMIC PROPERTY GROUP LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A20254',
  'DYNAMIC PROPERTY GROUP LLC (Tax Code: A20254)',
  7044,
  12.00,
  20,
  20,
  15,
  12,
  8,
  7,
  82,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 82: MITZEL, BURT A
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A20892',
  'MITZEL, BURT A (Tax Code: A20892)',
  5317,
  12.00,
  20,
  10,
  15,
  12,
  8,
  7,
  72,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 83: MITZEL, BURT A
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A20893',
  'MITZEL, BURT A (Tax Code: A20893)',
  5162,
  12.00,
  20,
  10,
  15,
  12,
  8,
  7,
  72,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 84: STRAND, RICHARD
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A21336',
  'STRAND, RICHARD (Tax Code: A21336)',
  1008,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 85: ARSTEIN, JESSE
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A22556',
  'ARSTEIN, JESSE (Tax Code: A22556)',
  2056,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 86: PROPERTY OWNERS ASSOCIATION RACQUET CLUB
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A24350A',
  'PROPERTY OWNERS ASSOCIATION RACQUET CLUB (Tax Code: A24350A)',
  487,
  12.00,
  5,
  10,
  15,
  12,
  8,
  7,
  57,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 87: TRYAN, SHARYN
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A25224',
  'TRYAN, SHARYN (Tax Code: A25224)',
  1251,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 88: REIWALDT, ISABEL
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A25315',
  'REIWALDT, ISABEL (Tax Code: A25315)',
  1846,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 89: TURLEY, GREGORY F
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A30295U',
  'TURLEY, GREGORY F (Tax Code: A30295U)',
  2462,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 90: RT'S VISION LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A30629',
  'RT'S VISION LLC (Tax Code: A30629)',
  2982,
  12.00,
  15,
  20,
  15,
  12,
  8,
  7,
  77,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 91: RT'S VISION LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A30630',
  'RT'S VISION LLC (Tax Code: A30630)',
  3365,
  12.00,
  15,
  20,
  15,
  12,
  8,
  7,
  77,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 92: RT'S VISION LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A30648',
  'RT'S VISION LLC (Tax Code: A30648)',
  928,
  12.00,
  5,
  20,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 93: RT'S VISION LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A30649',
  'RT'S VISION LLC (Tax Code: A30649)',
  1052,
  12.00,
  10,
  20,
  15,
  12,
  8,
  7,
  72,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 94: REGAL LAND DAYBREAK LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A36073',
  'REGAL LAND DAYBREAK LLC (Tax Code: A36073)',
  40,
  12.00,
  5,
  20,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 95: TESKE, WILLIAM V
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A36136R',
  'TESKE, WILLIAM V (Tax Code: A36136R)',
  3401,
  12.00,
  15,
  10,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 96: TAYLOR, ZACHARY J & CANDICE
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A36533J',
  'TAYLOR, ZACHARY J & CANDICE (Tax Code: A36533J)',
  2171,
  12.00,
  10,
  10,
  15,
  12,
  8,
  7,
  62,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

-- Property 97: FALCON RIDGE LLC
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  'yellowstone-2023-auction-1787361889069',
  'A36547',
  'FALCON RIDGE LLC (Tax Code: A36547)',
  956,
  12.00,
  5,
  20,
  15,
  12,
  8,
  7,
  67,
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

COMMIT;

-- Verification query
SELECT
  c.county_name,
  c.state,
  COUNT(o.id) as total_opportunities,
  SUM(o.lien_amount) as total_lien_amount,
  ROUND(AVG(o.total_score), 1) as avg_score
FROM counties c
LEFT JOIN opportunities o ON o.county_id = c.id
WHERE c.state = 'MT' AND c.county_name = 'Yellowstone'
GROUP BY c.id, c.county_name, c.state;
