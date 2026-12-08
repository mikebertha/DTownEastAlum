// 2026 in-season data, pulled from Yahoo (league 394009) after Week 13 on 2026-12-08.
// Standings/results reconcile exactly with Yahoo's W-L, PF and PA for all 12 teams.
// Seed odds are a Monte Carlo model (300k sims): each team's Week 14 score is drawn from its season mean/spread.
// Seeding follows Yahoo's standings rule: record, then total season points (incl. Week 14).
const SEASON_ASOF = "Week 13 final \u00b7 Dec 8, 2026";

const STANDINGS_2026 = [
 {
  "rank": 1,
  "team": "Eskimo Brothers",
  "slug": "brett-mariani",
  "w": 10,
  "l": 3,
  "pf": 1802.05,
  "pa": 1607.13,
  "streak": "L1",
  "status": "in"
 },
 {
  "rank": 2,
  "team": "Thug Lifo",
  "slug": "greg-yayac",
  "w": 9,
  "l": 4,
  "pf": 1797.5,
  "pa": 1554.03,
  "streak": "W3",
  "status": "in"
 },
 {
  "rank": 3,
  "team": "Taylor's TIGHT End",
  "slug": "james-snyder",
  "w": 9,
  "l": 4,
  "pf": 1791.74,
  "pa": 1591.16,
  "streak": "W1",
  "status": "in"
 },
 {
  "rank": 4,
  "team": "JBLA",
  "slug": "mike-bertha",
  "w": 9,
  "l": 4,
  "pf": 1753.82,
  "pa": 1551.57,
  "streak": "W5",
  "status": "in"
 },
 {
  "rank": 5,
  "team": "Allar Akbar",
  "slug": "colin-maxwell",
  "w": 9,
  "l": 4,
  "pf": 1646.81,
  "pa": 1477.47,
  "streak": "L1",
  "status": "in"
 },
 {
  "rank": 6,
  "team": "Playoff Dark Horse",
  "slug": "tony-yacenda",
  "w": 8,
  "l": 5,
  "pf": 1508.58,
  "pa": 1621.98,
  "streak": "W2",
  "status": "alive"
 },
 {
  "rank": 7,
  "team": "Broboken No Jokin",
  "slug": "jon-bradley",
  "w": 7,
  "l": 6,
  "pf": 1698.48,
  "pa": 1637.24,
  "streak": "W1",
  "status": "alive"
 },
 {
  "rank": 8,
  "team": "Nowhere to go but up",
  "slug": "austen-musso",
  "w": 5,
  "l": 8,
  "pf": 1622.59,
  "pa": 1686.24,
  "streak": "W2",
  "status": "out"
 },
 {
  "rank": 9,
  "team": "Return of the Mac",
  "slug": "chris-mcfarland",
  "w": 5,
  "l": 8,
  "pf": 1490.81,
  "pa": 1633.17,
  "streak": "L2",
  "status": "out"
 },
 {
  "rank": 10,
  "team": "A Team Has No Name",
  "slug": "dave-orr",
  "w": 4,
  "l": 9,
  "pf": 1498.35,
  "pa": 1636.49,
  "streak": "L3",
  "status": "out"
 },
 {
  "rank": 11,
  "team": "Black Swans",
  "slug": "justin-claffey",
  "w": 2,
  "l": 11,
  "pf": 1456.73,
  "pa": 1709.45,
  "streak": "L4",
  "status": "out"
 },
 {
  "rank": 12,
  "team": "GoLong Hellen Keller",
  "slug": "bobby-mainello",
  "w": 1,
  "l": 12,
  "pf": 1233.76,
  "pa": 1595.29,
  "streak": "L11",
  "status": "out"
 }
];

const RESULTS_2026 = [
 {
  "week": 1,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 185.4,
    "b": "Broboken No Jokin",
    "sb": 111.4
   },
   {
    "a": "A Team Has No Name",
    "sa": 100.6,
    "b": "Playoff Dark Horse",
    "sb": 134.6
   },
   {
    "a": "Black Swans",
    "sa": 134.4,
    "b": "Nowhere to go but up",
    "sb": 163.95
   },
   {
    "a": "GoLong Hellen Keller",
    "sa": 74.23,
    "b": "Allar Akbar",
    "sb": 124.7
   },
   {
    "a": "JBLA",
    "sa": 120.2,
    "b": "Taylor's TIGHT End",
    "sb": 128.4
   },
   {
    "a": "Return of the Mac",
    "sa": 114.75,
    "b": "Thug Lifo",
    "sb": 178.1
   }
  ]
 },
 {
  "week": 2,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 160.5,
    "b": "Playoff Dark Horse",
    "sb": 143.65
   },
   {
    "a": "A Team Has No Name",
    "sa": 92.8,
    "b": "Taylor's TIGHT End",
    "sb": 127.55
   },
   {
    "a": "Black Swans",
    "sa": 130.85,
    "b": "Broboken No Jokin",
    "sb": 102.5
   },
   {
    "a": "GoLong Hellen Keller",
    "sa": 132.25,
    "b": "Thug Lifo",
    "sb": 116.4
   },
   {
    "a": "JBLA",
    "sa": 125,
    "b": "Allar Akbar",
    "sb": 125.15
   },
   {
    "a": "Nowhere to go but up",
    "sa": 116.9,
    "b": "Return of the Mac",
    "sb": 99.48
   }
  ]
 },
 {
  "week": 3,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 120,
    "b": "Taylor's TIGHT End",
    "sb": 107.6
   },
   {
    "a": "A Team Has No Name",
    "sa": 110.9,
    "b": "Allar Akbar",
    "sb": 150.5
   },
   {
    "a": "Black Swans",
    "sa": 106.14,
    "b": "Playoff Dark Horse",
    "sb": 106.15
   },
   {
    "a": "Broboken No Jokin",
    "sa": 79.15,
    "b": "Return of the Mac",
    "sb": 149.7
   },
   {
    "a": "JBLA",
    "sa": 111.45,
    "b": "GoLong Hellen Keller",
    "sb": 98.5
   },
   {
    "a": "Nowhere to go but up",
    "sa": 105.35,
    "b": "Thug Lifo",
    "sb": 129.95
   }
  ]
 },
 {
  "week": 4,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 96.35,
    "b": "Allar Akbar",
    "sb": 139.3
   },
   {
    "a": "JBLA",
    "sa": 147.75,
    "b": "A Team Has No Name",
    "sb": 111.75
   },
   {
    "a": "Black Swans",
    "sa": 124.05,
    "b": "Taylor's TIGHT End",
    "sb": 136.15
   },
   {
    "a": "Broboken No Jokin",
    "sa": 95.85,
    "b": "Thug Lifo",
    "sb": 140.6
   },
   {
    "a": "GoLong Hellen Keller",
    "sa": 125.65,
    "b": "Nowhere to go but up",
    "sb": 145.15
   },
   {
    "a": "Playoff Dark Horse",
    "sa": 114.5,
    "b": "Return of the Mac",
    "sb": 111.17
   }
  ]
 },
 {
  "week": 5,
  "games": [
   {
    "a": "JBLA",
    "sa": 111.32,
    "b": "Eskimo Brothers",
    "sb": 168
   },
   {
    "a": "A Team Has No Name",
    "sa": 135.85,
    "b": "GoLong Hellen Keller",
    "sb": 110.3
   },
   {
    "a": "Black Swans",
    "sa": 134.35,
    "b": "Allar Akbar",
    "sb": 140.25
   },
   {
    "a": "Broboken No Jokin",
    "sa": 196.72,
    "b": "Nowhere to go but up",
    "sb": 119.8
   },
   {
    "a": "Playoff Dark Horse",
    "sa": 123.33,
    "b": "Thug Lifo",
    "sb": 119
   },
   {
    "a": "Taylor's TIGHT End",
    "sa": 174.09,
    "b": "Return of the Mac",
    "sb": 141.69
   }
  ]
 },
 {
  "week": 6,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 141.35,
    "b": "A Team Has No Name",
    "sb": 135.6
   },
   {
    "a": "JBLA",
    "sa": 92.45,
    "b": "Black Swans",
    "sb": 79.4
   },
   {
    "a": "Broboken No Jokin",
    "sa": 134.25,
    "b": "GoLong Hellen Keller",
    "sb": 91.44
   },
   {
    "a": "Allar Akbar",
    "sa": 81.1,
    "b": "Return of the Mac",
    "sb": 121.78
   },
   {
    "a": "Nowhere to go but up",
    "sa": 109.75,
    "b": "Playoff Dark Horse",
    "sb": 140.35
   },
   {
    "a": "Taylor's TIGHT End",
    "sa": 119.1,
    "b": "Thug Lifo",
    "sb": 141.2
   }
  ]
 },
 {
  "week": 7,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 127.2,
    "b": "GoLong Hellen Keller",
    "sb": 99.25
   },
   {
    "a": "A Team Has No Name",
    "sa": 128.9,
    "b": "Black Swans",
    "sb": 119.7
   },
   {
    "a": "Broboken No Jokin",
    "sa": 111.77,
    "b": "Playoff Dark Horse",
    "sb": 89.85
   },
   {
    "a": "JBLA",
    "sa": 143.7,
    "b": "Return of the Mac",
    "sb": 104.85
   },
   {
    "a": "Allar Akbar",
    "sa": 151.7,
    "b": "Thug Lifo",
    "sb": 127.95
   },
   {
    "a": "Nowhere to go but up",
    "sa": 127.5,
    "b": "Taylor's TIGHT End",
    "sb": 135.7
   }
  ]
 },
 {
  "week": 8,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 146.45,
    "b": "Black Swans",
    "sb": 131.19
   },
   {
    "a": "A Team Has No Name",
    "sa": 146.05,
    "b": "Return of the Mac",
    "sb": 84.35
   },
   {
    "a": "Broboken No Jokin",
    "sa": 160.69,
    "b": "Taylor's TIGHT End",
    "sb": 135.2
   },
   {
    "a": "GoLong Hellen Keller",
    "sa": 86.85,
    "b": "Playoff Dark Horse",
    "sb": 91.9
   },
   {
    "a": "JBLA",
    "sa": 137.9,
    "b": "Thug Lifo",
    "sb": 161.4
   },
   {
    "a": "Allar Akbar",
    "sa": 117.96,
    "b": "Nowhere to go but up",
    "sb": 110.55
   }
  ]
 },
 {
  "week": 9,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 79.9,
    "b": "Return of the Mac",
    "sb": 111.09
   },
   {
    "a": "A Team Has No Name",
    "sa": 111.7,
    "b": "Thug Lifo",
    "sb": 113.95
   },
   {
    "a": "Black Swans",
    "sa": 102.14,
    "b": "GoLong Hellen Keller",
    "sb": 97.1
   },
   {
    "a": "Broboken No Jokin",
    "sa": 147.05,
    "b": "Allar Akbar",
    "sb": 110.3
   },
   {
    "a": "JBLA",
    "sa": 155.85,
    "b": "Nowhere to go but up",
    "sb": 151.15
   },
   {
    "a": "Playoff Dark Horse",
    "sa": 112.98,
    "b": "Taylor's TIGHT End",
    "sb": 159.9
   }
  ]
 },
 {
  "week": 10,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 175.8,
    "b": "Thug Lifo",
    "sb": 117.25
   },
   {
    "a": "A Team Has No Name",
    "sa": 151.85,
    "b": "Nowhere to go but up",
    "sb": 124.04
   },
   {
    "a": "Black Swans",
    "sa": 126.88,
    "b": "Return of the Mac",
    "sb": 128.2
   },
   {
    "a": "JBLA",
    "sa": 158.45,
    "b": "Broboken No Jokin",
    "sb": 126.9
   },
   {
    "a": "GoLong Hellen Keller",
    "sa": 86.35,
    "b": "Taylor's TIGHT End",
    "sb": 171.4
   },
   {
    "a": "Allar Akbar",
    "sa": 172.55,
    "b": "Playoff Dark Horse",
    "sb": 92.67
   }
  ]
 },
 {
  "week": 11,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 133.2,
    "b": "Nowhere to go but up",
    "sb": 106.15
   },
   {
    "a": "A Team Has No Name",
    "sa": 100.05,
    "b": "Broboken No Jokin",
    "sb": 112.95
   },
   {
    "a": "Black Swans",
    "sa": 108.6,
    "b": "Thug Lifo",
    "sb": 146.9
   },
   {
    "a": "GoLong Hellen Keller",
    "sa": 80.85,
    "b": "Return of the Mac",
    "sb": 120.7
   },
   {
    "a": "JBLA",
    "sa": 160.3,
    "b": "Playoff Dark Horse",
    "sb": 70.87
   },
   {
    "a": "Allar Akbar",
    "sa": 109.05,
    "b": "Taylor's TIGHT End",
    "sb": 140.45
   }
  ]
 },
 {
  "week": 12,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 138.55,
    "b": "Broboken No Jokin",
    "sb": 135.75
   },
   {
    "a": "A Team Has No Name",
    "sa": 94.1,
    "b": "Playoff Dark Horse",
    "sb": 130.15
   },
   {
    "a": "Black Swans",
    "sa": 71.98,
    "b": "Nowhere to go but up",
    "sb": 136.95
   },
   {
    "a": "GoLong Hellen Keller",
    "sa": 83.19,
    "b": "Allar Akbar",
    "sb": 115.95
   },
   {
    "a": "JBLA",
    "sa": 176.45,
    "b": "Taylor's TIGHT End",
    "sb": 116.9
   },
   {
    "a": "Return of the Mac",
    "sa": 109.9,
    "b": "Thug Lifo",
    "sb": 206.6
   }
  ]
 },
 {
  "week": 13,
  "games": [
   {
    "a": "Eskimo Brothers",
    "sa": 129.35,
    "b": "Playoff Dark Horse",
    "sb": 157.58
   },
   {
    "a": "A Team Has No Name",
    "sa": 78.2,
    "b": "Taylor's TIGHT End",
    "sb": 139.3
   },
   {
    "a": "Black Swans",
    "sa": 87.05,
    "b": "Broboken No Jokin",
    "sb": 183.5
   },
   {
    "a": "GoLong Hellen Keller",
    "sa": 67.8,
    "b": "Thug Lifo",
    "sb": 98.2
   },
   {
    "a": "JBLA",
    "sa": 113,
    "b": "Allar Akbar",
    "sb": 108.3
   },
   {
    "a": "Nowhere to go but up",
    "sa": 105.35,
    "b": "Return of the Mac",
    "sb": 93.15
   }
  ]
 }
];

const WEEK14_2026 = [
 {
  "a": "Eskimo Brothers",
  "b": "Taylor's TIGHT End",
  "oddsA": 51
 },
 {
  "a": "Thug Lifo",
  "b": "Nowhere to go but up",
  "oddsA": 65
 },
 {
  "a": "Allar Akbar",
  "b": "A Team Has No Name",
  "oddsA": 64
 },
 {
  "a": "JBLA",
  "b": "GoLong Hellen Keller",
  "oddsA": 91
 },
 {
  "a": "Playoff Dark Horse",
  "b": "Black Swans",
  "oddsA": 55
 },
 {
  "a": "Broboken No Jokin",
  "b": "Return of the Mac",
  "oddsA": 67
 }
];

const SEED_ODDS_2026 = {
 "Eskimo Brothers": {
  "inPct": 100.0,
  "seeds": {
   "1": 57.3,
   "2": 18.7,
   "3": 19.5,
   "4": 4.5
  }
 },
 "Thug Lifo": {
  "inPct": 100.0,
  "seeds": {
   "1": 19.9,
   "2": 39.2,
   "3": 9.3,
   "4": 15.0,
   "5": 16.7
  }
 },
 "Taylor's TIGHT End": {
  "inPct": 100.0,
  "seeds": {
   "1": 21.8,
   "2": 20.9,
   "3": 11.8,
   "4": 22.4,
   "5": 23.0
  }
 },
 "JBLA": {
  "inPct": 100.0,
  "seeds": {
   "1": 1.0,
   "2": 20.3,
   "3": 46.0,
   "4": 26.9,
   "5": 5.8
  }
 },
 "Allar Akbar": {
  "inPct": 100.0,
  "seeds": {
   "2": 1.0,
   "3": 13.3,
   "4": 31.2,
   "5": 54.5
  }
 },
 "Playoff Dark Horse": {
  "inPct": 69.9,
  "seeds": {
   "6": 69.9
  }
 },
 "Broboken No Jokin": {
  "inPct": 30.1,
  "seeds": {
   "6": 30.1
  }
 }
};

const SEED_SCENARIOS_2026 = [
 {
  "winners": [
   "Eskimo Brothers",
   "Thug Lifo",
   "Allar Akbar",
   "JBLA"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "11-3",
    "tied": false
   },
   {
    "team": "Thug Lifo",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "9-5",
    "tied": false
   }
  ],
  "minGap": 43.7
 },
 {
  "winners": [
   "Eskimo Brothers",
   "Thug Lifo",
   "Allar Akbar",
   "GoLong Hellen Keller"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "11-3",
    "tied": false
   },
   {
    "team": "Thug Lifo",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 37.9
 },
 {
  "winners": [
   "Eskimo Brothers",
   "Thug Lifo",
   "A Team Has No Name",
   "JBLA"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "11-3",
    "tied": false
   },
   {
    "team": "Thug Lifo",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 43.7
 },
 {
  "winners": [
   "Eskimo Brothers",
   "Thug Lifo",
   "A Team Has No Name",
   "GoLong Hellen Keller"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "11-3",
    "tied": false
   },
   {
    "team": "Thug Lifo",
    "rec": "10-4",
    "tied": false
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 37.9
 },
 {
  "winners": [
   "Eskimo Brothers",
   "Nowhere to go but up",
   "Allar Akbar",
   "JBLA"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "11-3",
    "tied": false
   },
   {
    "team": "JBLA",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Thug Lifo",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 5.8
 },
 {
  "winners": [
   "Eskimo Brothers",
   "Nowhere to go but up",
   "Allar Akbar",
   "GoLong Hellen Keller"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "11-3",
    "tied": false
   },
   {
    "team": "Allar Akbar",
    "rec": "10-4",
    "tied": false
   },
   {
    "team": "Thug Lifo",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 5.8
 },
 {
  "winners": [
   "Eskimo Brothers",
   "Nowhere to go but up",
   "A Team Has No Name",
   "JBLA"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "11-3",
    "tied": false
   },
   {
    "team": "JBLA",
    "rec": "10-4",
    "tied": false
   },
   {
    "team": "Thug Lifo",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 5.8
 },
 {
  "winners": [
   "Eskimo Brothers",
   "Nowhere to go but up",
   "A Team Has No Name",
   "GoLong Hellen Keller"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "11-3",
    "tied": false
   },
   {
    "team": "Thug Lifo",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 5.8
 },
 {
  "winners": [
   "Taylor's TIGHT End",
   "Thug Lifo",
   "Allar Akbar",
   "JBLA"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Thug Lifo",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "10-4",
    "tied": true
   }
  ],
  "minGap": 4.5
 },
 {
  "winners": [
   "Taylor's TIGHT End",
   "Thug Lifo",
   "Allar Akbar",
   "GoLong Hellen Keller"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Thug Lifo",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "9-5",
    "tied": false
   }
  ],
  "minGap": 4.5
 },
 {
  "winners": [
   "Taylor's TIGHT End",
   "Thug Lifo",
   "A Team Has No Name",
   "JBLA"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Thug Lifo",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "9-5",
    "tied": false
   }
  ],
  "minGap": 4.5
 },
 {
  "winners": [
   "Taylor's TIGHT End",
   "Thug Lifo",
   "A Team Has No Name",
   "GoLong Hellen Keller"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Thug Lifo",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 4.5
 },
 {
  "winners": [
   "Taylor's TIGHT End",
   "Nowhere to go but up",
   "Allar Akbar",
   "JBLA"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Thug Lifo",
    "rec": "9-5",
    "tied": false
   }
  ],
  "minGap": 10.3
 },
 {
  "winners": [
   "Taylor's TIGHT End",
   "Nowhere to go but up",
   "Allar Akbar",
   "GoLong Hellen Keller"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Thug Lifo",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 10.3
 },
 {
  "winners": [
   "Taylor's TIGHT End",
   "Nowhere to go but up",
   "A Team Has No Name",
   "JBLA"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Thug Lifo",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 10.3
 },
 {
  "winners": [
   "Taylor's TIGHT End",
   "Nowhere to go but up",
   "A Team Has No Name",
   "GoLong Hellen Keller"
  ],
  "order": [
   {
    "team": "Eskimo Brothers",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Taylor's TIGHT End",
    "rec": "10-4",
    "tied": true
   },
   {
    "team": "Thug Lifo",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "JBLA",
    "rec": "9-5",
    "tied": true
   },
   {
    "team": "Allar Akbar",
    "rec": "9-5",
    "tied": true
   }
  ],
  "minGap": 10.3
 }
];

const HIGHLIGHTS_2026 = {
 "high": {
  "week": 12,
  "team": "Thug Lifo",
  "pts": 206.6
 },
 "low": {
  "week": 13,
  "team": "GoLong Hellen Keller",
  "pts": 67.8
 },
 "closest": {
  "week": 3,
  "a": "Black Swans",
  "sa": 106.14,
  "b": "Playoff Dark Horse",
  "sb": 106.15
 },
 "blowout": {
  "week": 12,
  "a": "Return of the Mac",
  "sa": 109.9,
  "b": "Thug Lifo",
  "sb": 206.6
 }
};

const PF_THROUGH_WK13 = {
 "Eskimo Brothers": 1802.05,
 "Thug Lifo": 1797.5,
 "Taylor's TIGHT End": 1791.74,
 "JBLA": 1753.82,
 "Allar Akbar": 1646.81,
 "Playoff Dark Horse": 1508.58,
 "Broboken No Jokin": 1698.48,
 "Nowhere to go but up": 1622.59,
 "Return of the Mac": 1490.81,
 "A Team Has No Name": 1498.35,
 "Black Swans": 1456.73,
 "GoLong Hellen Keller": 1233.76
};
