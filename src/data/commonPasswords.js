// Core well-known passwords
const base = [
  // Top commonly used passwords
  "password", "123456", "password123", "12345678", "qwerty", "abc123",
  "monkey", "1234567", "letmein", "trustno1", "dragon", "baseball",
  "iloveyou", "master", "sunshine", "ashley", "bailey", "passw0rd",
  "shadow", "123123", "654321", "superman", "qazwsx", "michael",
  "football", "password1", "password2", "password3", "welcome",
  "login", "hello", "charlie", "donald", "password!", "qwerty123",
  "1q2w3e4r", "12341234", "qwertyuiop", "123456789", "1234567890",
  "0987654321", "1111111", "11111111", "000000", "111111", "222222",
  "333333", "444444", "555555", "666666", "777777", "888888", "999999",
  "123321", "666666", "112233", "121212", "123654", "159357", "7777777",
  "1234qwer", "1q2w3e", "admin", "admin123", "admin1234", "administrator",
  "root", "toor", "pass", "pass123", "test", "test123", "guest",
  "guest123", "user", "user123", "demo", "demo123", "access",
  "access14", "action", "albert", "alex", "alexander", "andrea",
  "andrew", "angel", "anmelden", "anna", "anthony", "apache",
  "apple", "arsenal", "arthur", "asdfgh", "asdfghjkl", "asdfasdf",
  "august", "austin", "batman", "beatrice", "beautiful", "beaver",
  "beavis", "bigdog", "birdie", "biteme", "black", "blazer",
  "blonde", "blondie", "blowme", "bond007", "bongo", "boomer",
  "boston", "boxer", "brandon", "brasil", "brave", "brazil",
  "brittany", "bronco", "broncos", "brother", "brown", "bubba",
  "buddy", "bulldog", "buster", "butter", "butthead", "button",
  "calvin", "camaro", "camera", "canada", "captain", "carlos",
  "carter", "casper", "charles", "cheater", "cheese", "chelsea",
  "chester", "chicago", "chicken", "chris", "christian", "christmas",
  "christopher", "claire", "classic", "clifford", "clueless", "cobra",
  "coffee", "college", "columbia", "compaq", "computer", "condor",
  "connect", "cookie", "cool", "cooper", "cougar", "cowboy",
  "cowboys", "daddy", "dakota", "dallas", "daniel", "danielle",
  "dark", "darkness", "darwin", "david", "debbie", "diamond",
  "diablo", "dirty", "disney", "dodge", "dominic", "dominique",
  "donald", "eagle", "eagle1", "earth", "easter", "edward",
  "einstein", "elizabeth", "emerald", "emily", "enterprise", "eric",
  "erotic", "eternal", "eveready", "extra", "extreme", "falcon",
  "fantasy", "ferrari", "fire", "fish", "florida", "flower",
  "football1", "forever", "frank", "fred", "freedom", "friend",
  "froggy", "fucker", "g3tm3", "gandalf", "garfield", "genesis",
  "george", "gerald", "ghost", "ginger", "global", "glory",
  "golden", "golfer", "google", "grace", "green", "guitar",
  "gumby", "gunner", "hammer", "hannah", "happy", "hardcore",
  "harold", "harry", "hawaii", "helpme", "henry", "honda",
  "horse", "hotdog", "hotel", "hunter", "iceman", "india",
  "indiana", "internet", "ironman", "jake", "james", "jasmine",
  "jasper", "javelin", "jennifer", "jenny", "jessica", "jesus",
  "jockey", "john", "johnny", "johnson", "joker", "jonathan",
  "joseph", "joshua", "junior", "justin", "karen", "kevin",
  "killer", "kings", "knight", "lambda", "lakers", "laptop",
  "laura", "lauren", "lazer", "leather", "legend", "letmein1",
  "light", "linda", "linux", "lisa", "little", "liverpool",
  "london", "love", "lovely", "lover", "lucky", "luke",
  "magic", "mango", "mario", "mark", "marley", "martin",
  "marvin", "matrix", "matt", "matthew", "maverick", "maximus",
  "melissa", "mercury", "merlin", "michael1", "michelle", "midnight",
  "miller", "minecraft", "miracle", "miss", "misty", "money",
  "moon", "morgan", "morning", "mortal", "mother", "motley",
  "mountain", "mouse", "music", "mustang", "nagios", "nancy",
  "ninja", "nirvana", "nofear", "nothing", "november", "nugget",
  "ocean", "oliver", "olympic", "omega", "oracle", "orange",
  "oscar", "outlaws", "outside", "pa$$word", "pakistan", "panther",
  "paris", "parrot", "patrick", "patriot", "peaches", "peanut",
  "pepper", "peter", "phantom", "phoenix", "piano", "pickle",
  "player", "please", "police", "pookie", "porsche", "power",
  "pretty", "prince", "princess1", "private", "public", "purple",
  "python", "qwert", "rabbit", "racing", "raiders", "rainbow",
  "ranger", "rangers", "raptor", "redsox", "redskins", "rescue",
  "richard", "robert", "robin", "rock", "rocket", "roman",
  "romeo", "ronaldo", "rugby", "russia", "rusty", "samantha",
  "samson", "samuel", "sarah", "saturn", "school", "scooby",
  "scooter", "scorpio", "scotland", "sebastian", "secret", "secure",
  "september", "service", "seven", "sexy", "shooter", "silver",
  "simple", "simpsons", "single", "skippy", "slayer", "smiley",
  "smokey", "snowball", "snowman", "soccer", "sophie", "spanky",
  "sparky", "spider", "spike", "spirit", "sport", "squirt",
  "startrek", "starwars", "steeler", "steelers", "steven", "sticky",
  "storm", "string", "strong", "stupid", "success", "summer",
  "super", "superstar", "sword", "system", "tamara", "tanya",
  "taylor", "temple", "tennis", "teresa", "terminal", "texas",
  "thomas", "thunder", "tiger", "tigers", "tiffany", "tomcat",
  "topgun", "topSecret", "toyota", "travis", "tree", "tucker",
  "turtle", "tweety", "ubuntu", "umbrella", "united", "universe",
  "vampire", "vegas", "victor", "victoria", "viking", "violet",
  "virginia", "vision", "vodka", "warrior", "water", "wayne",
  "white", "william", "willie", "wilson", "winner", "winter",
  "wizard", "wolf", "wolverine", "xavier", "yamaha", "yellow",
  "zachary", "zeppelin", "zigzag", "zodiac", "zombie",

  // Keyboard walks
  "qweasdzxc", "asdzxc", "zxcvbn", "zxcvbnm", "poiuytrewq",
  "mnbvcxz", "1qaz2wsx", "2wsx3edc", "3edc4rfv", "4rfv5tgb",
  "1qazxsw2", "!qaz2wsx", "1qaz@wsx", "qwerty1", "qwerty12",
  "asdf1234", "asdfgh1", "zxcvbn1",

  // Common substitution patterns
  "p@ssword", "passw0rd", "p4ssword", "pa$$word", "p@$$w0rd",
  "p@55w0rd", "pa55word", "passw0rd1", "p@ssw0rd1", "adm1n",
  "s3cur1ty", "s3cur3", "l0gin", "w3lcome", "w3lc0me",
  "l3tm3in", "h3ll0", "s3cr3t", "1ntern3t", "s3rv1ce",

  // Common years appended to words
  "password2020", "password2021", "password2022", "password2023", "password2024",
  "admin2020", "admin2021", "admin2022", "admin2023", "admin2024",
  "welcome2020", "welcome2021", "welcome2022", "welcome2023", "welcome2024",
  "login2020", "login2021", "login2022", "login2023", "login2024",
  "user2020", "user2021", "user2022", "user2023", "user2024",
  "qwerty2020", "qwerty2021", "qwerty2022", "qwerty2023", "qwerty2024",

  // Names + years (popular first names)
  "michael2019", "michael2020", "michael2021", "michael2022", "michael2023",
  "jessica2019", "jessica2020", "jessica2021", "jessica2022", "jessica2023",
  "ashley2019", "ashley2020", "ashley2021", "ashley2022", "ashley2023",
  "matthew2019", "matthew2020", "matthew2021", "matthew2022", "matthew2023",
  "daniel2019", "daniel2020", "daniel2021", "daniel2022", "daniel2023",
  "christopher2020", "christopher2021", "christopher2022", "christopher2023",
  "andrew2020", "andrew2021", "andrew2022", "andrew2023",
  "joshua2020", "joshua2021", "joshua2022", "joshua2023",
  "david2020", "david2021", "david2022", "david2023",
  "james2020", "james2021", "james2022", "james2023",
  "robert2020", "robert2021", "robert2022", "robert2023",
  "john2020", "john2021", "john2022", "john2023",
  "sarah2020", "sarah2021", "sarah2022", "sarah2023",
  "emily2020", "emily2021", "emily2022", "emily2023",
  "hannah2020", "hannah2021", "hannah2022", "hannah2023",
  "emma2020", "emma2021", "emma2022", "emma2023",
  "olivia2020", "olivia2021", "olivia2022", "olivia2023",
  "sophia2020", "sophia2021", "sophia2022", "sophia2023",
  "isabella2020", "isabella2021", "isabella2022", "isabella2023",
  "mia2020", "mia2021", "mia2022", "mia2023",
  "charlotte2020", "charlotte2021", "charlotte2022", "charlotte2023",
  "amelia2020", "amelia2021", "amelia2022", "amelia2023",
  "harper2020", "harper2021", "harper2022", "harper2023",
  "evelyn2020", "evelyn2021", "evelyn2022", "evelyn2023",
  "abigail2020", "abigail2021", "abigail2022", "abigail2023",
  "elijah2020", "elijah2021", "elijah2022", "elijah2023",
  "william2020", "william2021", "william2022", "william2023",
  "noah2020", "noah2021", "noah2022", "noah2023",
  "liam2020", "liam2021", "liam2022", "liam2023",
  "mason2020", "mason2021", "mason2022", "mason2023",
  "logan2020", "logan2021", "logan2022", "logan2023",
  "lucas2020", "lucas2021", "lucas2022", "lucas2023",
  "aiden2020", "aiden2021", "aiden2022", "aiden2023",
  "oliver2020", "oliver2021", "oliver2022", "oliver2023",
  "ethan2020", "ethan2021", "ethan2022", "ethan2023",
  "jacob2020", "jacob2021", "jacob2022", "jacob2023",

  // Sports teams
  "manchester", "chelsea123", "arsenal123", "liverpool123",
  "barcelona", "realmadrid", "juventus", "lakers123",
  "celtics", "knicks", "yankees", "dodgers", "redsox1",

  // Pop culture
  "starwars1", "startrek1", "pokemon", "pokemon1", "pikachu",
  "naruto", "dragonball", "zelda", "mario123", "minecraft1",
  "fortnite", "roblox", "instagram", "facebook", "twitter",
  "google123", "apple123", "netflix", "spotify",

  // Simple words with numbers
  "cool123", "love123", "happy123", "fire123", "rock123",
  "blue123", "red123", "green123", "gold123", "black123",
  "white123", "dark123", "light123", "good123", "best123",
  "new123", "old123", "big123", "small123", "fast123",

  // Common short passwords
  "1234", "12345", "123", "1111", "0000", "9999", "1212",
  "2222", "3333", "4444", "5555", "6666", "7777", "8888",
  "1234567", "12345678", "123456789", "1234567890",
  "abc", "abcd", "abcde", "abcdef", "abcdefg",
  "aaa", "aaaa", "aaaaa", "bbb", "bbbb", "ccc",
  "aaaaaa", "bbbbbb", "cccccc", "dddddd", "eeeeee",

  // Common passphrases / words
  "iloveyou1", "iloveyou2", "iloveU", "iluvu",
  "fuckyou", "fuckyou1", "fuckoff", "bitch", "asshole",
  "bastard", "motherfucker", "cuntface", "dickhead",

  // IT / sysadmin defaults
  "changeme", "changeme1", "change_me", "default", "default1",
  "password!", "Password1", "Password123", "Password1!",
  "P@ssword1", "P@ssword!", "P@ss123", "P@ss1234",
  "Admin123", "Admin@123", "Admin1234", "Admin#123",
  "admin@123", "admin#123", "Admin123!", "admin1234!",
  "Welcome1", "Welcome@1", "Welcome123", "Welcome#1",
  "Test1234", "Test@123", "testing", "testing123",
  "letmein1", "letmein!", "letmein2", "LetMeIn1",
  "mustang1", "mustang2", "sunshine1", "sunshine2",
  "shadow1", "shadow123", "hunter1", "hunter2", "hunter123",
  "baseball1", "baseball2", "football2", "soccer1", "soccer123",
  "batman1", "batman123", "superman1", "superman123",
  "dragon1", "dragon123", "dragonfly", "dragonmaster",
  "master1", "master2", "master123", "masterkey",
  "monkey1", "monkey2", "monkey123", "monkeyass",
  "magic1", "magic123", "angel1", "angel123",
  "harley", "harley1", "harley123", "harleydavidson",
  "ranger1", "ranger123", "ranger99", "maverick1", "maverick123",
  "panther1", "panther123", "cougar1", "cougar123",
  "eagle123", "falcon1", "falcon123", "cobra1", "cobra123",
  "ghost1", "ghost123", "phantom1", "phantom123",
  "silver1", "silver123", "golden1", "golden123",
  "storm1", "storm123", "thunder1", "thunder123",
  "viking1", "viking123", "warrior1", "warrior123",
  "samurai", "samurai1", "samurai123", "ninja1", "ninja123",
  "pirate", "pirate1", "pirate123", "outlaw", "outlaw1",
  "rebel", "rebel1", "rebel123", "rogue", "rogue1",
  "titan", "titan1", "titan123", "gladiator", "gladiator1",
  "general", "general1", "captain1", "captain123",
  "colonel", "colonel1", "colonel123",
  "matrix1", "matrix123", "oracle1", "oracle123",
  "genesis1", "genesis123", "exodus", "exodus1",
  "babylon", "babylon1", "armageddon", "armageddon1",
  "apocalypse", "apocalypse1", "revelations", "nemesis",
  "nemesis1", "overlord", "overlord1",

  // Common word + 1 patterns
  "password01", "admin01", "user01", "test01", "login01",
  "welcome01", "guest01", "demo01", "access01", "secure01",
];

// Generate numeric sequences 000000–009999 (10,000 entries)
const numericSeq = [];
for (let i = 0; i <= 9999; i++) {
  numericSeq.push(String(i).padStart(6, "0"));
}

// Generate "password1" through "password999"
const passwordNums = [];
for (let i = 1; i <= 999; i++) passwordNums.push(`password${i}`);

// Generate "admin1" through "admin999"
const adminNums = [];
for (let i = 1; i <= 999; i++) adminNums.push(`admin${i}`);

// Generate "user1" through "user999"
const userNums = [];
for (let i = 1; i <= 999; i++) userNums.push(`user${i}`);

// Generate "login1" through "login999"
const loginNums = [];
for (let i = 1; i <= 999; i++) loginNums.push(`login${i}`);

// Generate "welcome1" through "welcome999"
const welcomeNums = [];
for (let i = 1; i <= 999; i++) welcomeNums.push(`welcome${i}`);

// Generate "master1" through "master999"
const masterNums = [];
for (let i = 1; i <= 999; i++) masterNums.push(`master${i}`);

// Generate "dragon1" through "dragon99"
const dragonNums = [];
for (let i = 1; i <= 99; i++) dragonNums.push(`dragon${i}`);

// Generate "test1" through "test999"
const testNums = [];
for (let i = 1; i <= 999; i++) testNums.push(`test${i}`);

// Generate "guest1" through "guest999"
const guestNums = [];
for (let i = 1; i <= 999; i++) guestNums.push(`guest${i}`);

// Generate "qwerty1" through "qwerty99"
const qwertyNums = [];
for (let i = 1; i <= 99; i++) qwertyNums.push(`qwerty${i}`);

const commonPasswords = new Set([
  ...base,
  ...numericSeq,
  ...passwordNums,
  ...adminNums,
  ...userNums,
  ...loginNums,
  ...welcomeNums,
  ...masterNums,
  ...dragonNums,
  ...testNums,
  ...guestNums,
  ...qwertyNums,
]);

export default commonPasswords;
