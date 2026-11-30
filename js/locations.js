// GlobePost location catalog — country → state → city, for the admin picker.
// Only regions with real courier coverage; Africa is deliberately absent.
// Every city listed here is merged into CITIES (see below), so routes,
// search and the globe can use the new codes immediately.

const LOCATIONS = {
  'Argentina': {
    'Buenos Aires': [['EZE', 'Buenos Aires', -34.604, -58.382]],
    'Córdoba': [['COR', 'Córdoba', -31.417, -64.183]],
    'Mendoza': [['MDZ', 'Mendoza', -32.89, -68.84]],
  },
  'Australia': {
    'New South Wales': [['SYD', 'Sydney', -33.869, 151.209], ['NTL', 'Newcastle', -32.917, 151.783]],
    'Victoria': [['MEL', 'Melbourne', -37.814, 144.963]],
    'Queensland': [['BNE', 'Brisbane', -27.47, 153.026], ['CNS', 'Cairns', -16.919, 145.778]],
    'Western Australia': [['PER', 'Perth', -31.952, 115.861]],
    'South Australia': [['ADL', 'Adelaide', -34.929, 138.601]],
    'Tasmania': [['HBA', 'Hobart', -42.883, 147.332]],
    'Northern Territory': [['DRW', 'Darwin', -12.463, 130.845]],
    'ACT': [['CBR', 'Canberra', -35.281, 149.128]],
  },
  'Austria': {
    'Vienna': [['VIE', 'Vienna', 48.11, 16.57]],
    'Tyrol': [['INN', 'Innsbruck', 47.26, 11.344]],
    'Salzburg': [['SZG', 'Salzburg', 47.793, 13.006]],
  },
  'Belgium': {
    'Brussels': [['BRU', 'Brussels', 50.901, 4.484]],
    'Antwerp': [['ANR', 'Antwerp', 51.22, 4.403]],
    'Liège': [['LGG', 'Liège', 50.68, 5.443]],
  },
  'Brazil': {
    'São Paulo': [['GRU', 'São Paulo', -23.551, -46.634], ['CGH', 'Campinas', -23.007, -47.135]],
    'Rio de Janeiro': [['GIG', 'Rio de Janeiro', -22.81, -43.25]],
    'Minas Gerais': [['CNF', 'Belo Horizonte', -19.922, -43.945]],
    'Bahia': [['SSA', 'Salvador', -12.907, -38.322]],
    'Rio Grande do Sul': [['POA', 'Porto Alegre', -30.035, -51.23]],
    'Paraná': [['CWB', 'Curitiba', -25.533, -49.272]],
  },
  'Canada': {
    'Ontario': [['YYZ', 'Toronto', 43.653, -79.383], ['YOW', 'Ottawa', 45.421, -75.697], ['YHM', 'Hamilton', 43.174, -79.93]],
    'Quebec': [['YUL', 'Montréal', 45.502, -73.567], ['YQB', 'Québec City', 46.791, -71.389]],
    'British Columbia': [['YVR', 'Vancouver', 49.283, -123.121], ['YYJ', 'Victoria', 48.647, -123.426]],
    'Alberta': [['YYC', 'Calgary', 51.131, -114.01], ['YEG', 'Edmonton', 53.301, -113.881]],
    'Manitoba': [['YWG', 'Winnipeg', 49.895, -97.239]],
  },
  'Chile': {
    'Santiago': [['SCL', 'Santiago', -33.393, -70.786]],
    'Valparaíso': [['VAP', 'Valparaíso', -33.046, -71.62]],
    'Magallanes': [['PUQ', 'Punta Arenas', -53.004, -70.855]],
  },
  'China': {
    'Beijing': [['PEK', 'Beijing', 40.08, 116.584]],
    'Shanghai': [['SHA', 'Shanghai', 31.23, 121.474]],
    'Guangdong': [['SZX', 'Shenzhen', 22.543, 114.058], ['CAN', 'Guangzhou', 23.129, 113.264]],
    'Hong Kong SAR': [['HKG', 'Hong Kong', 22.319, 114.169]],
    'Zhejiang': [['HGH', 'Hangzhou', 30.274, 120.155]],
    'Jiangsu': [['NKG', 'Nanjing', 31.747, 118.867]],
    'Sichuan': [['CTU', 'Chengdu', 30.573, 104.067]],
    'Hubei': [['WUH', 'Wuhan', 30.593, 114.306]],
    'Fujian': [['FOC', 'Fuzhou', 25.935, 119.31]],
    'Shandong': [['TAO', 'Qingdao', 36.067, 120.383]],
  },
  'Colombia': {
    'Bogotá D.C.': [['BOG', 'Bogotá', 4.711, -74.072]],
    'Antioquia': [['MDE', 'Medellín', 6.248, -75.587]],
    'Atlántico': [['CTG', 'Cartagena', 10.391, -75.514]],
  },
  'Denmark': {
    'Capital Region': [['CPH', 'Copenhagen', 55.618, 12.565]],
    'Central Denmark': [['AAR', 'Aarhus', 56.157, 10.214]],
    'North Denmark': [['AAL', 'Aalborg', 57.093, 9.922]],
  },
  'Finland': {
    'Uusimaa': [['HEL', 'Helsinki', 60.17, 24.938]],
    'Pirkanmaa': [['TMP', 'Tampere', 61.498, 23.761]],
    'Southwest Finland': [['TKU', 'Turku', 60.452, 22.267]],
  },
  'France': {
    'Île-de-France': [['CDG', 'Paris', 49.01, 2.548]],
    'Auvergne-Rhône-Alpes': [['LYS', 'Lyon', 45.724, 4.816], ['CMF', 'Chambéry', 45.638, 5.977]],
    'Provence-Alpes-Côte d’Azur': [['MRS', 'Marseille', 43.439, 5.221], ['NCE', 'Nice', 43.658, 7.216]],
    'Occitanie': [['TLS', 'Toulouse', 43.63, 1.396]],
    'Nouvelle-Aquitaine': [['BOD', 'Bordeaux', 44.828, -0.556]],
  },
  'Germany': {
    'Berlin': [['BER', 'Berlin', 52.52, 13.405]],
    'Hesse': [['FRA', 'Frankfurt', 50.11, 8.682]],
    'Bavaria': [['MUC', 'Munich', 48.135, 11.582], ['NUE', 'Nuremberg', 49.499, 11.078]],
    'North Rhine-Westphalia': [['DUS', 'Düsseldorf', 50.739, 6.794], ['CGN', 'Cologne', 50.876, 6.96]],
    'Hamburg': [['HAM', 'Hamburg', 53.63, 9.989]],
    'Lower Saxony': [['HAJ', 'Hanover', 52.461, 9.76]],
    'Baden-Württemberg': [['STR', 'Stuttgart', 48.69, 9.193]],
    'Saxony': [['DRS', 'Dresden', 51.133, 13.737]],
  },
  'Greece': {
    'Attica': [['ATH', 'Athens', 37.936, 23.944]],
    'Central Macedonia': [['SKG', 'Thessaloniki', 40.52, 22.973]],
  },
  'India': {
    'Delhi': [['DEL', 'New Delhi', 28.614, 77.209]],
    'Maharashtra': [['BOM', 'Mumbai', 19.076, 72.878]],
    'Karnataka': [['BLR', 'Bengaluru', 12.972, 77.594]],
    'Tamil Nadu': [['MAA', 'Chennai', 13.083, 80.27]],
    'West Bengal': [['CCU', 'Kolkata', 22.573, 88.364]],
    'Telangana': [['HYD', 'Hyderabad', 17.385, 78.487]],
    'Gujarat': [['AMD', 'Ahmedabad', 23.023, 72.571]],
    'Uttar Pradesh': [['LKO', 'Lucknow', 26.761, 80.889]],
    'Punjab': [['IXC', 'Chandigarh', 30.674, 76.788]],
    'Kerala': [['COK', 'Kochi', 9.948, 76.274]],
  },
  'Indonesia': {
    'Jakarta': [['CGK', 'Jakarta', -6.175, 106.656]],
    'Bali': [['DPS', 'Denpasar', -8.748, 115.167]],
    'West Java': [['BDO', 'Bandung', -6.901, 107.619]],
  },
  'Ireland': {
    'Leinster': [['DUB', 'Dublin', 53.421, -6.27]],
    'Munster': [['ORK', 'Cork', 51.841, -8.492]],
    'Mid-West': [['SNN', 'Shannon', 52.702, -8.925]],
  },
  'Israel': {
    'Tel Aviv District': [['TLV', 'Tel Aviv', 32.011, 34.887]],
    'Jerusalem District': [['JLM', 'Jerusalem', 31.768, 35.214]],
  },
  'Italy': {
    'Lazio': [['FCO', 'Rome', 41.8, 12.239]],
    'Lombardy': [['MXP', 'Milan', 45.63, 8.723]],
    'Campania': [['NAP', 'Naples', 40.886, 14.291]],
    'Veneto': [['VCE', 'Venice', 45.441, 12.316]],
  },
  'Japan': {
    'Tokyo': [['HND', 'Tokyo', 35.676, 139.65], ['NRT', 'Chiba', 35.765, 140.386]],
    'Osaka': [['KIX', 'Osaka', 34.434, 135.244]],
    'Aichi': [['NGO', 'Nagoya', 35.166, 136.916]],
    'Hokkaido': [['CTS', 'Sapporo', 42.775, 141.692]],
    'Fukuoka': [['FUK', 'Fukuoka', 33.586, 130.45]],
  },
  'Malaysia': {
    'Selangor': [['KUL', 'Kuala Lumpur', 2.746, 101.71]],
    'Penang': [['PEN', 'George Town', 5.414, 100.329]],
    'Johor': [['JHB', 'Johor Bahru', 1.493, 103.742]],
  },
  'Mexico': {
    'Mexico City': [['MEX', 'Mexico City', 19.433, -99.133]],
    'Nuevo León': [['MTY', 'Monterrey', 25.796, -100.31]],
    'Jalisco': [['GDL', 'Guadalajara', 20.659, -103.35]],
    'Baja California': [['TIJ', 'Tijuana', 32.533, -116.97]],
    'Yucatán': [['MID', 'Mérida', 20.937, -89.657]],
  },
  'Netherlands': {
    '': [['AMS', 'Amsterdam', 52.367, 4.904], ['RTM', 'Rotterdam', 51.924, 4.478], ['EIN', 'Eindhoven', 51.47, 5.39], ['GRQ', 'Groningen', 53.126, 6.58]],
  },
  'New Zealand': {
    'Auckland': [['AKL', 'Auckland', -36.849, 174.763]],
    'Wellington': [['WLG', 'Wellington', -41.287, 174.776]],
    'Canterbury': [['CHC', 'Christchurch', -43.489, 172.63]],
  },
  'Norway': {
    'Oslo': [['OSL', 'Oslo', 59.914, 10.752]],
    'Vestland': [['BGO', 'Bergen', 60.293, 5.218]],
    'Trøndelag': [['TRD', 'Trondheim', 63.458, 10.924]],
  },
  'Philippines': {
    'Metro Manila': [['MNL', 'Manila', 14.599, 120.984]],
    'Cebu': [['CEB', 'Cebu City', 10.316, 123.885]],
    'Davao Region': [['DVO', 'Davao City', 7.125, 125.644]],
  },
  'Poland': {
    'Masovia': [['WAW', 'Warsaw', 52.23, 21.011]],
    'Lesser Poland': [['KRK', 'Kraków', 50.078, 19.785]],
    'Lower Silesia': [['WRO', 'Wrocław', 51.103, 17.042]],
    'Greater Poland': [['POZ', 'Poznań', 52.407, 16.925]],
  },
  'Portugal': {
    'Lisbon': [['LIS', 'Lisbon', 38.722, -9.139]],
    'Porto': [['OPO', 'Porto', 41.15, -8.611]],
    'Faro': [['FAO', 'Faro', 37.014, -7.966]],
  },
  'Qatar': {
    'Doha': [['DOH', 'Doha', 25.285, 51.531]],
  },
  'Saudi Arabia': {
    'Riyadh': [['RUH', 'Riyadh', 24.964, 46.702]],
    'Makkah': [['JED', 'Jeddah', 21.67, 39.152]],
    'Eastern Province': [['DMM', 'Dammam', 26.471, 49.798]],
  },
  'Singapore': {
    '': [['SIN', 'Singapore', 1.352, 103.82]],
  },
  'South Korea': {
    'Seoul Capital Area': [['ICN', 'Seoul', 37.46, 126.441]],
    'Busan': [['PUS', 'Busan', 35.18, 129.075]],
    'Jeju': [['CJU', 'Jeju', 33.507, 126.493]],
  },
  'Spain': {
    'Madrid': [['MAD', 'Madrid', 40.417, -3.704]],
    'Catalonia': [['BCN', 'Barcelona', 41.297, 2.083]],
    'Andalusia': [['SVQ', 'Seville', 37.418, -5.984], ['AGP', 'Málaga', 36.675, -4.477]],
    'Valencia': [['VLC', 'Valencia', 39.47, -0.376]],
  },
  'Sweden': {
    'Stockholm': [['ARN', 'Stockholm', 59.652, 17.919]],
    'Västra Götaland': [['GOT', 'Gothenburg', 57.709, 11.975]],
    'Skåne': [['MMX', 'Malmö', 55.536, 13.037]],
  },
  'Switzerland': {
    'Zürich': [['ZRH', 'Zürich', 47.377, 8.542]],
    'Geneva': [['GVA', 'Geneva', 46.238, 6.109]],
    'Basel-Stadt': [['BSL', 'Basel', 47.553, 7.588]],
  },
  'Thailand': {
    'Bangkok': [['BKK', 'Bangkok', 13.69, 100.75]],
    'Chiang Mai': [['CNX', 'Chiang Mai', 18.788, 98.985]],
    'Phuket': [['HKT', 'Phuket', 8.113, 98.306]],
  },
  'Turkey': {
    'Istanbul': [['IST', 'Istanbul', 41.275, 28.752]],
    'Ankara': [['ESB', 'Ankara', 39.95, 32.689]],
    'İzmir': [['ADB', 'İzmir', 38.295, 27.156]],
  },
  'United Arab Emirates': {
    'Dubai': [['DXB', 'Dubai', 25.205, 55.271]],
    'Abu Dhabi': [['AUH', 'Abu Dhabi', 24.454, 54.651]],
    'Sharjah': [['SHJ', 'Sharjah', 25.329, 55.514]],
  },
  'United Kingdom': {
    'England': [['LHR', 'London', 51.507, -0.128], ['MAN', 'Manchester', 53.479, -2.245], ['BHX', 'Birmingham', 52.454, -1.738], ['LPL', 'Liverpool', 53.396, -2.888], ['NCL', 'Newcastle', 55.037, -1.692]],
    'Scotland': [['EDI', 'Edinburgh', 55.953, -3.188], ['GLA', 'Glasgow', 55.864, -4.252]],
    'Wales': [['CWL', 'Cardiff', 51.481, -3.179]],
    'Northern Ireland': [['BFS', 'Belfast', 54.657, -6.216]],
  },
  'United States': {
    'Alabama': [['BHM', 'Birmingham', 33.519, -86.811], ['HSV', 'Huntsville', 34.73, -86.586], ['MGM', 'Montgomery', 32.367, -86.3]],
    'Alaska': [['ANC', 'Anchorage', 61.218, -149.901], ['FAI', 'Fairbanks', 64.838, -147.716], ['JNU', 'Juneau', 58.302, -134.42]],
    'Arizona': [['PHX', 'Phoenix', 33.448, -112.074], ['TUS', 'Tucson', 32.222, -110.971]],
    'Arkansas': [['LIT', 'Little Rock', 34.747, -92.29], ['XNA', 'Bentonville', 36.282, -94.307]],
    'California': [['LAX', 'Los Angeles', 34.052, -118.244], ['SFO', 'San Francisco', 37.775, -122.419], ['SAN', 'San Diego', 32.716, -117.161], ['SMF', 'Sacramento', 38.582, -121.493], ['OAK', 'Oakland', 37.804, -122.271]],
    'Colorado': [['DEN', 'Denver', 39.739, -104.99], ['COS', 'Colorado Springs', 38.834, -104.822]],
    'Connecticut': [['BDL', 'Hartford', 41.765, -72.673], ['HVN', 'New Haven', 41.295, -72.887]],
    'Delaware': [['ILG', 'Wilmington', 39.679, -75.515], ['DOV', 'Dover', 39.158, -75.466]],
    'Florida': [['MIA', 'Miami', 25.762, -80.192], ['TPA', 'Tampa', 27.951, -82.457], ['MCO', 'Orlando', 28.532, -81.379], ['JAX', 'Jacksonville', 30.332, -81.656]],
    'Georgia': [['ATL', 'Atlanta', 33.749, -84.388], ['SAV', 'Savannah', 32.081, -81.091], ['AGS', 'Augusta', 33.471, -81.963]],
    'Hawaii': [['HNL', 'Honolulu', 21.307, -157.858], ['OGG', 'Kahului', 20.899, -156.449], ['ITO', 'Hilo', 19.71, -155.049]],
    'Idaho': [['BOI', 'Boise', 43.616, -116.202], ['IDA', 'Idaho Falls', 43.514, -112.035]],
    'Illinois': [['ORD', 'Chicago', 41.878, -87.63], ['SPI', 'Springfield', 39.844, -89.678], ['BMI', 'Bloomington', 40.477, -88.916]],
    'Indiana': [['IND', 'Indianapolis', 39.768, -86.158], ['FWA', 'Fort Wayne', 41.079, -85.097], ['EVV', 'Evansville', 37.972, -87.571]],
    'Iowa': [['DSM', 'Des Moines', 41.594, -93.62], ['CID', 'Cedar Rapids', 41.885, -91.727]],
    'Kansas': [['ICT', 'Wichita', 37.69, -97.337], ['TOP', 'Topeka', 39.07, -95.627]],
    'Kentucky': [['SDF', 'Louisville', 38.253, -85.759], ['LEX', 'Lexington', 38.04, -84.504], ['CVG', 'Hebron', 39.049, -84.672]],
    'Louisiana': [['MSY', 'New Orleans', 29.993, -90.043], ['BTR', 'Baton Rouge', 30.545, -91.142], ['SHV', 'Shreveport', 32.447, -93.819]],
    'Maine': [['PWM', 'Portland', 43.658, -70.257], ['BGR', 'Bangor', 44.807, -68.771]],
    'Maryland': [['BWI', 'Baltimore', 39.177, -76.668], ['ANN', 'Annapolis', 38.978, -76.492]],
    'Massachusetts': [['BOS', 'Boston', 42.36, -71.059], ['ORH', 'Worcester', 42.263, -71.793], ['HYA', 'Hyannis', 41.669, -70.288]],
    'Michigan': [['DTW', 'Detroit', 42.332, -83.046], ['GRR', 'Grand Rapids', 42.881, -85.523], ['LAN', 'Lansing', 42.779, -84.588]],
    'Minnesota': [['MSP', 'Minneapolis', 44.978, -93.265], ['STP', 'Saint Paul', 44.954, -93.09], ['DLH', 'Duluth', 46.787, -92.176]],
    'Mississippi': [['JAN', 'Jackson', 32.299, -90.075], ['GPT', 'Gulfport', 30.352, -89.064]],
    'Missouri': [['STL', 'Saint Louis', 38.627, -90.199], ['MCI', 'Kansas City', 39.297, -94.713], ['SGF', 'Springfield', 37.239, -93.388]],
    'Montana': [['BIL', 'Billings', 45.808, -108.543], ['MSO', 'Missoula', 46.919, -114.091]],
    'Nebraska': [['OMA', 'Omaha', 41.299, -95.936], ['LNK', 'Lincoln', 40.85, -96.759]],
    'Nevada': [['LAS', 'Las Vegas', 36.17, -115.136], ['RNO', 'Reno', 39.499, -119.768]],
    'New Hampshire': [['MHT', 'Manchester', 42.935, -71.44], ['PSM', 'Portsmouth', 43.078, -70.811]],
    'New Jersey': [['EWR', 'Newark', 40.736, -74.172], ['TTN', 'Trenton', 40.218, -74.743], ['ACY', 'Atlantic City', 39.365, -74.577]],
    'New Mexico': [['ABQ', 'Albuquerque', 35.084, -106.65], ['SAF', 'Santa Fe', 35.617, -105.885]],
    'New York': [['JFK', 'New York', 40.713, -74.006], ['ALB', 'Albany', 42.666, -73.778], ['BUF', 'Buffalo', 42.94, -78.88], ['ROC', 'Rochester', 43.169, -77.611]],
    'North Carolina': [['CLT', 'Charlotte', 35.227, -80.843], ['RDU', 'Raleigh', 35.878, -78.787], ['GSO', 'Greensboro', 36.096, -79.937], ['ILM', 'Wilmington', 34.269, -77.896]],
    'North Dakota': [['FAR', 'Fargo', 46.921, -96.816], ['BIS', 'Bismarck', 46.773, -100.747]],
    'Ohio': [['CMH', 'Columbus', 39.961, -82.999], ['CLE', 'Cleveland', 41.411, -81.85], ['DAY', 'Dayton', 39.902, -84.219], ['TOL', 'Toledo', 41.587, -83.828]],
    'Oklahoma': [['OKC', 'Oklahoma City', 35.468, -97.521], ['TUL', 'Tulsa', 36.199, -95.888]],
    'Oregon': [['PDX', 'Portland', 45.589, -122.596], ['EUG', 'Eugene', 44.05, -123.087], ['RDM', 'Redmond', 44.254, -121.15]],
    'Pennsylvania': [['PHL', 'Philadelphia', 39.953, -75.165], ['PIT', 'Pittsburgh', 40.492, -80.232], ['MDT', 'Harrisburg', 40.273, -76.765], ['ABE', 'Allentown', 40.652, -75.44]],
    'Rhode Island': [['PVD', 'Providence', 41.822, -71.419], ['NPT', 'Newport', 41.524, -71.387]],
    'South Carolina': [['CHS', 'Charleston', 32.777, -79.931], ['CAE', 'Columbia', 33.942, -81.116], ['GSP', 'Greenville', 34.853, -82.22]],
    'South Dakota': [['FSD', 'Sioux Falls', 43.583, -96.744], ['RAP', 'Rapid City', 44.039, -103.056]],
    'Tennessee': [['MEM', 'Memphis', 35.15, -90.049], ['BNA', 'Nashville', 36.126, -86.677], ['TYS', 'Knoxville', 35.961, -83.921], ['CHA', 'Chattanooga', 35.042, -85.207]],
    'Texas': [['IAH', 'Houston', 29.984, -95.341], ['DFW', 'Dallas', 32.899, -97.04], ['AUS', 'Austin', 30.267, -97.743], ['SAT', 'San Antonio', 29.534, -98.47], ['ELP', 'El Paso', 31.807, -106.377]],
    'Utah': [['SLC', 'Salt Lake City', 40.761, -111.891], ['OGD', 'Ogden', 41.194, -111.974], ['PVU', 'Provo', 40.22, -111.66]],
    'Vermont': [['BTV', 'Burlington', 44.476, -73.212], ['MPV', 'Montpelier', 44.195, -72.547]],
    'Virginia': [['IAD', 'Dulles', 38.953, -77.457], ['ORF', 'Norfolk', 36.895, -76.201], ['RIC', 'Richmond', 37.546, -77.317]],
    'Washington': [['SEA', 'Seattle', 47.45, -122.309], ['GEG', 'Spokane', 47.62, -117.534], ['TAC', 'Tacoma', 47.253, -122.444]],
    'West Virginia': [['CRW', 'Charleston', 38.373, -81.593], ['HTW', 'Huntington', 38.423, -82.443]],
    'Wisconsin': [['MKE', 'Milwaukee', 43.039, -87.906], ['MSN', 'Madison', 43.073, -89.401], ['GRB', 'Green Bay', 44.485, -88.129]],
    'Wyoming': [['CHE', 'Cheyenne', 41.14, -104.812], ['CPR', 'Casper', 42.916, -106.464]],
  },
  'Vietnam': {
    'Ho Chi Minh City': [['SGN', 'Ho Chi Minh City', 10.823, 106.629]],
    'Hanoi': [['HAN', 'Hanoi', 21.029, 105.854]],
    'Da Nang': [['DAD', 'Da Nang', 16.054, 108.199]],
  },
};

// code → { country, state } — used to prefill the cascade picker.
const LOC_INDEX = {};

(function mergeLocations() {
  for (const [country, states] of Object.entries(LOCATIONS)) {
    for (const [state, cities] of Object.entries(states)) {
      for (const entry of cities) {
        const [code, city, lat, lon] = entry;
        LOC_INDEX[code] = { country, state };
        if (!CITIES[code]) CITIES[code] = { city, country, lat, lon };
      }
    }
  }
})();

function locCountries() {
  return Object.keys(LOCATIONS);
}

function locStates(country) {
  const states = LOCATIONS[country];
  if (!states) return [];
  const names = Object.keys(states).filter((s) => s !== '');
  return names.length ? names : [];
}

function locCities(country, state) {
  const states = LOCATIONS[country];
  if (!states) return [];
  if (!state) {
    // Country without states: cities live under the '' key.
    if (states['']) return states[''];
    return Object.values(states).flat();
  }
  return states[state] || [];
}

/** City code list for a country+state, or every code when either is blank. */
function locCodes(country, state) {
  if (!country && !state) return Object.keys(CITIES);
  return locCities(country, state).map((c) => c[0]);
}
