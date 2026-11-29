const WORDS = {
	de: {
		animals: {
			name: "Tiere",
			words: ["Hund", "Katze", "Pferd", "Elefant", "Giraffe", "Löwe", "Tiger", "Zebra", "Pinguin", "Delfin", "Hamster", "Igel", "Eule", "Adler", "Fuchs", "Wolf", "Bär", "Hase", "Schlange", "Krokodil", "Papagei", "Schildkröte", "Känguru", "Eichhörnchen", "Erdmännchen", "Nashorn", "Kamel", "Koala", "Panda", "Otter", "Biber", "Dachs", "Reh", "Hirsch", "Elch", "Luchs", "Gepard", "Flamingo", "Storch", "Gorilla"],
		},
		food: {
			name: "Essen",
			words: ["Apfel", "Banane", "Birne", "Erdbeere", "Kirsche", "Pizza", "Nudeln", "Brot", "Käse", "Butter", "Honig", "Suppe", "Salat", "Karotte", "Tomate", "Gurke", "Kartoffel", "Reis", "Schokolade", "Kuchen", "Joghurt", "Müsli", "Knödel", "Wurst", "Brezel", "Melone", "Ananas", "Traube", "Zitrone", "Paprika", "Zwiebel", "Spinat", "Brokkoli", "Erbse", "Bohne", "Pommes", "Lasagne", "Spaghetti", "Burger", "Quark", "Marmelade"],
		},
		sports: {
			name: "Sport",
			words: ["Fußball", "Tennis", "Handball", "Schwimmen", "Reiten", "Turnen", "Klettern", "Skifahren", "Rodeln", "Judo", "Karate", "Tanzen", "Radfahren", "Laufen", "Basketball", "Volleyball", "Leichtathletik", "Golf", "Eishockey", "Surfen", "Segeln", "Rudern", "Boxen", "Fechten", "Badminton", "Bogenschießen", "Ringen", "Rugby", "Baseball", "Skateboard", "Joggen", "Wandern", "Tauchen", "Ballett", "Snowboard", "Kanu", "Triathlon", "Yoga"],
		},
		nature: {
			name: "Natur",
			words: ["Baum", "Blume", "Wald", "Wiese", "Berg", "Fluss", "See", "Meer", "Sonne", "Mond", "Stern", "Wolke", "Regen", "Schnee", "Wind", "Gewitter", "Blatt", "Wurzel", "Stein", "Sand", "Insel", "Vulkan", "Wasserfall", "Tal", "Moos", "Höhle", "Quelle", "Bach", "Teich", "Hügel", "Feld", "Strand", "Wüste", "Gletscher", "Rinde", "Pilz", "Gras", "Farn", "Knospe", "Zweig"],
		},
		jobs: {
			name: "Berufe",
			words: ["Bäcker/Bäckerin", "Koch/Köchin", "Pilot/Pilotin", "Lehrer/Lehrerin", "Gärtner/Gärtnerin", "Tischler/Tischlerin", "Friseur/Friseurin", "Maler/Malerin", "Förster/Försterin", "Tierarzt/Tierärztin", "Feuerwehr", "Polizist/Polizistin", "Richter/Richterin", "Bauer/Bäuerin", "Fischer/Fischerin", "Zahnarzt/Zahnärztin", "Mechaniker/Mechanikerin", "Astronaut/Astronautin", "Forscher/Forscherin", "Verkäufer/Verkäuferin", "Bauarbeiter/Bauarbeiterin", "Elektriker/Elektrikerin", "Musiker/Musikerin", "Sänger/Sängerin", "Tänzer/Tänzerin", "Schauspieler/Schauspielerin", "Journalist/Journalistin", "Architekt/Architektin", "Programmierer/Programmiererin", "Krankenpfleger/Krankenpflegerin", "Bibliothekar/Bibliothekarin", "Postbote/Postbotin", "Kapitän/Kapitänin", "Imker/Imkerin", "Zirkusartist/Zirkusartistin"],
		},
		school: {
			name: "Schule",
			words: ["Heft", "Buch", "Stift", "Lineal", "Radierer", "Schere", "Kleber", "Tafel", "Pause", "Klasse", "Schultasche", "Mathe", "Deutsch", "Englisch", "Musik", "Kunst", "Turnhalle", "Zeugnis", "Ferien", "Hausaufgabe", "Pinsel", "Zirkel", "Atlas", "Globus", "Spitzer", "Füller", "Mäppchen", "Geodreieck", "Kreide", "Direktor/Direktorin", "Schüler/Schülerin", "Schulhof", "Diktat", "Aufsatz", "Stundenplan", "Bücherei", "Erdkunde", "Sachkunde", "Biologie"],
		},
		space: {
			name: "Weltall",
			words: ["Planet", "Erde", "Mars", "Venus", "Jupiter", "Saturn", "Merkur", "Neptun", "Uranus", "Rakete", "Komet", "Mond", "Sonne", "Stern", "Galaxie", "Astronaut/Astronautin", "Satellit", "Meteor", "Teleskop", "Raumschiff", "Umlaufbahn", "Krater", "Schwerkraft", "Alien", "Asteroid", "Milchstraße", "Raumstation", "Weltraum", "Pluto", "Lichtjahr", "Kosmonaut/Kosmonautin", "Sonde", "Countdown", "Schwerelos"],
		},
		music: {
			name: "Musik",
			words: ["Gitarre", "Klavier", "Geige", "Trommel", "Flöte", "Trompete", "Harfe", "Cello", "Orgel", "Bass", "Lied", "Chor", "Konzert", "Note", "Takt", "Melodie", "Rhythmus", "Band", "Bühne", "Sänger/Sängerin", "Mikrofon", "Xylophon", "Tuba", "Saxophon", "Akkordeon", "Mundharmonika", "Klarinette", "Posaune", "Triangel", "Schlagzeug", "Dirigent/Dirigentin", "Orchester", "Kopfhörer", "Lautsprecher", "Tamburin", "Oper", "Ukulele"],
		},
		pirates: {
			name: "Piraten",
			words: ["Schatz", "Insel", "Kapitän/Kapitänin", "Papagei", "Kanone", "Säbel", "Flagge", "Anker", "Segel", "Karte", "Truhe", "Gold", "Fernrohr", "Holzbein", "Augenklappe", "Schiff", "Welle", "Hafen", "Matrose/Matrosin", "Kompass", "Münze", "Planke", "Mast", "Bucht", "Beute", "Strickleiter", "Ruder", "Fass", "Meuterei", "Kajüte", "Totenkopf"],
		},
		dinosaurs: {
			name: "Dinosaurier",
			words: ["Dino", "Fossil", "Knochen", "Vulkan", "Urzeit", "Saurier", "Kralle", "Zahn", "Schwanz", "Panzer", "Horn", "Farn", "Nest", "Meteorit", "Skelett", "Forscher/Forscherin", "Museum", "Spur", "Riese", "Tyrannosaurus", "Triceratops", "Stegosaurus", "Pteranodon", "Brachiosaurus", "Ausgrabung", "Bernstein", "Fleischfresser", "Sumpf", "Eierschale", "Urwald"],
		},
		fairytales: {
			name: "Märchen",
			words: ["Prinzessin", "Königin", "Drache", "Hexe", "Zauberer/Zauberin", "Fee", "Zwerg", "Riese", "Schloss", "Turm", "Krone", "Zauberstab", "Einhorn", "Frosch", "Spiegel", "Wald", "Apfel", "Kutsche", "Ritter", "Kobold", "Elfe", "Zaubertrank", "Fluch", "Wunsch", "Troll", "Bohnenranke", "Glasschuh", "Lebkuchenhaus", "Wolf", "Spindel"],
		},
		ocean: {
			name: "Unter Wasser",
			words: ["Hai", "Wal", "Delfin", "Qualle", "Krake", "Seestern", "Muschel", "Koralle", "Krebs", "Seepferdchen", "Robbe", "Schildkröte", "Taucher/Taucherin", "Riff", "Welle", "Sand", "Algen", "Perle", "Rochen", "Hummer", "Tintenfisch", "Garnele", "Seeigel", "Aal", "Kugelfisch", "Schnorchel", "Flosse", "Plankton", "Muräne", "Seegras"],
		},
		weather: {
			name: "Wetter",
			words: ["Sonne", "Regenbogen", "Schneeflocke", "Wind", "Sturm", "Blitz", "Donner", "Wolke", "Nebel", "Hagel", "Frost", "Tornado", "Hitze", "Kälte", "Gewitter", "Tau", "Orkan", "Thermometer", "Glatteis", "Schauer", "Dürre", "Platzregen", "Pfütze", "Regenschirm", "Brise", "Wetterhahn", "Klima", "Dunst", "Wetterbericht"],
		},
		body: {
			name: "Körper",
			words: ["Kopf", "Auge", "Ohr", "Nase", "Mund", "Zahn", "Zunge", "Hals", "Schulter", "Arm", "Hand", "Finger", "Daumen", "Bauch", "Rücken", "Bein", "Knie", "Fuß", "Zeh", "Herz", "Haare", "Ellbogen", "Lunge", "Gehirn", "Magen", "Wange", "Kinn", "Stirn", "Lippe", "Nabel", "Ferse", "Knöchel", "Muskel", "Wimper"],
		},
		clothes: {
			name: "Kleidung",
			words: ["Jacke", "Mantel", "Mütze", "Schal", "Socke", "Stiefel", "Kleid", "Rock", "Pullover", "Handschuh", "Gürtel", "Kappe", "Bluse", "Weste", "Pyjama", "Badehose", "Krawatte", "Sandale", "Anorak", "Hemd", "Strumpfhose", "Jeans", "Hosenträger", "Kapuze", "Hausschuh", "Turnschuh", "Bikini", "Schürze", "Hut", "Overall"],
		},
		vehicles: {
			name: "Fahrzeuge",
			words: ["Bus", "Zug", "Fahrrad", "Roller", "Motorrad", "Traktor", "Bagger", "Flugzeug", "Hubschrauber", "Schiff", "Rakete", "Taxi", "Lastwagen", "Feuerwehrauto", "Krankenwagen", "Straßenbahn", "Kutsche", "Ballon", "Segelboot", "Wohnmobil", "Polizeiauto", "Müllauto", "Gondel", "Fähre", "Kanu", "Einrad", "Seilbahn", "Skateboard", "Dreirad", "Kinderwagen"],
		},
		winter: {
			name: "Winter",
			words: ["Schneemann", "Schlitten", "Ski", "Eiszapfen", "Handschuh", "Mütze", "Schal", "Kamin", "Kerze", "Plätzchen", "Geschenk", "Tannenbaum", "Stern", "Engel", "Rentier", "Glocke", "Lebkuchen", "Kakao", "Iglu", "Pinguin", "Schneeball", "Schlittschuh", "Weihnachten", "Nikolaus", "Wunschzettel", "Punsch", "Frost", "Pulverschnee", "Eisbär", "Adventskranz"],
		},
		spooky: {
			name: "Gruselig",
			words: ["Gespenst", "Kürbis", "Hexe", "Besen", "Fledermaus", "Vampir", "Mumie", "Skelett", "Kerze", "Mond", "Eule", "Katze", "Kostüm", "Süßigkeit", "Geist", "Spinnennetz", "Kessel", "Monster", "Zombie", "Laterne", "Friedhof", "Schatten", "Werwolf", "Nebel", "Spukhaus", "Zaubertrank", "Krähe", "Gänsehaut", "Grusel", "Sarg"],
		},
		party: {
			name: "Geburtstag",
			words: ["Kuchen", "Kerze", "Geschenk", "Torte", "Party", "Gäste", "Spiel", "Musik", "Tanzen", "Konfetti", "Girlande", "Einladung", "Luftballon", "Krone", "Limonade", "Überraschung", "Schleife", "Muffin", "Lied", "Feier", "Freunde/Freundinnen", "Geburtstag", "Papierhut", "Schatzsuche", "Pizza", "Popcorn", "Glückwunsch", "Lachen", "Sackhüpfen", "Topfschlagen"],
		},
		circus: {
			name: "Zirkus",
			words: ["Clown", "Zelt", "Manege", "Artist/Artistin", "Akrobat/Akrobatin", "Jongleur/Jongleurin", "Zauberer/Zauberin", "Löwe", "Elefant", "Pferd", "Trapez", "Trommel", "Popcorn", "Applaus", "Direktor/Direktorin", "Einrad", "Kostüm", "Seiltänzer/Seiltänzerin", "Pudel", "Scheinwerfer", "Kanone", "Tusch", "Vorhang", "Zuschauer/Zuschauerin", "Dompteur/Dompteurin", "Stelzen", "Feuerspucker/Feuerspuckerin", "Ticket", "Wohnwagen", "Trampolin"],
		},
		knights: {
			name: "Ritterburg",
			words: ["Ritter", "Burg", "Schwert", "Schild", "Rüstung", "Helm", "Lanze", "Pferd", "Turnier", "Graben", "Zugbrücke", "Turm", "Fahne", "Wappen", "König", "Prinzessin", "Knappe", "Kerker", "Mauer", "Drache", "Bogen", "Festmahl", "Armbrust", "Katapult", "Thron", "Kettenhemd", "Visier", "Hofnarr", "Schmied/Schmiedin", "Fackel"],
		},
		insects: {
			name: "Krabbeltiere",
			words: ["Biene", "Hummel", "Wespe", "Ameise", "Marienkäfer", "Schmetterling", "Raupe", "Libelle", "Fliege", "Mücke", "Grille", "Heuschrecke", "Spinne", "Schnecke", "Regenwurm", "Assel", "Glühwürmchen", "Motte", "Floh", "Zecke", "Tausendfüßler", "Mistkäfer", "Skorpion", "Kokon", "Larve", "Hornisse", "Wanze", "Blattlaus", "Fühler", "Flügel"],
		},
		farm: {
			name: "Bauernhof",
			words: ["Kuh", "Schwein", "Schaf", "Ziege", "Pferd", "Huhn", "Hahn", "Küken", "Ente", "Gans", "Esel", "Hund", "Katze", "Traktor", "Scheune", "Stall", "Stroh", "Milch", "Feld", "Zaun", "Bauer/Bäuerin", "Mais", "Weizen", "Kalb", "Lamm", "Ferkel", "Fohlen", "Mistgabel", "Futter", "Weide"],
		},
		jungle: {
			name: "Dschungel",
			words: ["Affe", "Tiger", "Papagei", "Schlange", "Gorilla", "Faultier", "Tukan", "Jaguar", "Liane", "Krokodil", "Frosch", "Panther", "Elefant", "Leopard", "Nashorn", "Chamäleon", "Banane", "Regenwald", "Wasserfall", "Flusspferd", "Kolibri", "Orchidee", "Ameisenbär", "Schimpanse", "Okapi", "Tapir", "Mango", "Kakao", "Moskito", "Python"],
		},
		kitchen: {
			name: "Küche",
			words: ["Topf", "Pfanne", "Löffel", "Gabel", "Messer", "Teller", "Tasse", "Schüssel", "Herd", "Ofen", "Kühlschrank", "Schneebesen", "Sieb", "Kelle", "Waage", "Mixer", "Toaster", "Spüle", "Rezept", "Schürze", "Nudelholz", "Glas", "Becher", "Reibe", "Kanne", "Deckel", "Backblech", "Mikrowelle", "Spülmaschine", "Geschirr", "Serviette"],
		},
		camping: {
			name: "Camping",
			words: ["Zelt", "Schlafsack", "Lagerfeuer", "Taschenlampe", "Rucksack", "Wanderung", "Karte", "Kompass", "Wald", "See", "Marshmallow", "Stockbrot", "Hängematte", "Isomatte", "Kocher", "Sterne", "Mücke", "Wasserflasche", "Feuerholz", "Eule", "Hütte", "Kanu", "Hering", "Wohnwagen", "Angel", "Fernglas", "Proviant", "Lichtung", "Bach", "Picknick"],
		},
		sweets: {
			name: "Naschereien",
			words: ["Schokolade", "Bonbon", "Lutscher", "Gummibär", "Eis", "Keks", "Strudel", "Torte", "Muffin", "Waffel", "Zuckerwatte", "Lakritze", "Praline", "Pudding", "Popcorn", "Kaugummi", "Marmelade", "Honig", "Krapfen", "Karamell", "Sahne", "Brownie", "Donut", "Nougat", "Marzipan", "Baiser", "Milchshake", "Pfannkuchen", "Streusel", "Zimtschnecke"],
		},
		feelings: {
			name: "Gefühle",
			words: ["Freude", "Glück", "Liebe", "Mut", "Angst", "Wut", "Trauer", "Stolz", "Neugier", "Hoffnung", "Ruhe", "Spaß", "Staunen", "Langeweile", "Eifersucht", "Dankbarkeit", "Vertrauen", "Freundschaft", "Sehnsucht", "Überraschung", "Zufriedenheit", "Ärger", "Scham", "Mitleid", "Geduld", "Aufregung", "Heimweh", "Begeisterung", "Verlegenheit"],
		},
		detective: {
			name: "Detektiv",
			words: ["Lupe", "Rätsel", "Hinweis", "Geheimnis", "Detektiv/Detektivin", "Fingerabdruck", "Verdacht", "Zeuge/Zeugin", "Täter/Täterin", "Alibi", "Code", "Notizbuch", "Taschenlampe", "Fußspur", "Beweis", "Versteck", "Schlüssel", "Tresor", "Kamera", "Ermittler/Ermittlerin", "Verkleidung", "Geheimschrift", "Spion/Spionin", "Tarnung", "Diebstahl", "Fall", "Verhör", "Indiz", "Akte", "Funkgerät"],
		},
	},
	en: {
		animals: {
			name: "Animals",
			words: ["Dog", "Cat", "Horse", "Elephant", "Giraffe", "Lion", "Tiger", "Zebra", "Monkey", "Penguin", "Dolphin", "Hamster", "Hedgehog", "Owl", "Eagle", "Fox", "Wolf", "Bear", "Rabbit", "Snake", "Crocodile", "Parrot", "Turtle", "Kangaroo", "Squirrel", "Hippo", "Rhino", "Camel", "Koala", "Panda", "Otter", "Beaver", "Badger", "Deer", "Moose", "Lynx", "Cheetah", "Flamingo", "Stork", "Gorilla"],
		},
		food: {
			name: "Food",
			words: ["Apple", "Banana", "Pear", "Strawberry", "Cherry", "Pizza", "Noodles", "Bread", "Cheese", "Butter", "Honey", "Soup", "Salad", "Carrot", "Tomato", "Cucumber", "Potato", "Rice", "Chocolate", "Cake", "Yogurt", "Cereal", "Waffle", "Sausage", "Pretzel", "Melon", "Grapes", "Lemon", "Pepper", "Onion", "Spinach", "Broccoli", "Peas", "Beans", "Fries", "Lasagna", "Spaghetti", "Burger", "Jam", "Omelet", "Peach"],
		},
		sports: {
			name: "Sports",
			words: ["Soccer", "Tennis", "Handball", "Swimming", "Riding", "Gymnastics", "Climbing", "Skiing", "Sledding", "Judo", "Karate", "Dancing", "Cycling", "Running", "Basketball", "Volleyball", "Golf", "Hockey", "Surfing", "Sailing", "Rowing", "Boxing", "Skating", "Fencing", "Badminton", "Archery", "Wrestling", "Rugby", "Baseball", "Skateboarding", "Jogging", "Hiking", "Diving", "Ballet", "Snowboarding", "Canoeing", "Triathlon", "Yoga"],
		},
		nature: {
			name: "Nature",
			words: ["Tree", "Flower", "Forest", "Meadow", "Mountain", "River", "Lake", "Sea", "Sun", "Moon", "Star", "Cloud", "Rain", "Snow", "Wind", "Thunder", "Leaf", "Root", "Stone", "Sand", "Island", "Volcano", "Waterfall", "Valley", "Moss", "Cave", "Spring", "Stream", "Pond", "Cliff", "Field", "Beach", "Desert", "Glacier", "Branch", "Bark", "Mushroom", "Grass", "Fern", "Bud"],
		},
		jobs: {
			name: "Jobs",
			words: ["Baker", "Cook", "Pilot", "Doctor", "Teacher", "Gardener", "Carpenter", "Hairdresser", "Painter", "Ranger", "Vet", "Firefighter", "Police", "Judge", "Farmer", "Fisher", "Dentist", "Mechanic", "Astronaut", "Scientist", "Cashier", "Builder", "Electrician", "Musician", "Singer", "Dancer", "Actor/Actress", "Journalist", "Architect", "Programmer", "Nurse", "Librarian", "Postman/Postwoman", "Captain", "Beekeeper"],
		},
		school: {
			name: "School",
			words: ["Folder", "Book", "Pencil", "Ruler", "Eraser", "Scissors", "Glue", "Board", "Recess", "Class", "Backpack", "Math", "English", "History", "Music", "Art", "Gym", "Report", "Holidays", "Homework", "Brush", "Compass", "Atlas", "Globe", "Desk", "Sharpener", "Crayon", "Marker", "Chalk", "Teacher", "Student", "Playground", "Spelling", "Essay", "Timetable", "Library", "Geography", "Science", "Biology", "Principal"],
		},
		space: {
			name: "Space",
			words: ["Planet", "Earth", "Mars", "Venus", "Jupiter", "Saturn", "Mercury", "Neptune", "Uranus", "Rocket", "Comet", "Moon", "Sun", "Star", "Galaxy", "Astronaut", "Satellite", "Meteor", "Telescope", "Spaceship", "Orbit", "Crater", "Gravity", "Alien", "Asteroid", "Constellation", "Pluto", "Lightyear", "Cosmonaut", "Probe", "Launch", "Countdown", "Weightless", "Eclipse", "Nebula", "Universe"],
		},
		music: {
			name: "Music",
			words: ["Guitar", "Piano", "Violin", "Drum", "Flute", "Trumpet", "Harp", "Cello", "Organ", "Bass", "Song", "Choir", "Concert", "Note", "Beat", "Melody", "Rhythm", "Band", "Stage", "Singer", "Microphone", "Xylophone", "Tuba", "Saxophone", "Accordion", "Harmonica", "Clarinet", "Trombone", "Triangle", "Conductor", "Orchestra", "Headphones", "Speaker", "Tambourine", "Opera", "Ukulele", "Banjo"],
		},
		pirates: {
			name: "Pirates",
			words: ["Treasure", "Island", "Captain", "Parrot", "Cannon", "Sword", "Flag", "Anchor", "Deck", "Map", "Chest", "Gold", "Telescope", "Hook", "Eyepatch", "Ship", "Wave", "Harbor", "Sailor", "Compass", "Coin", "Plank", "Mast", "Bay", "Loot", "Rope", "Oar", "Barrel", "Mutiny", "Cabin", "Skull"],
		},
		dinosaurs: {
			name: "Dinosaurs",
			words: ["Dinosaur", "Fossil", "Bone", "Volcano", "Claw", "Tooth", "Tail", "Horn", "Fern", "Nest", "Meteor", "Skeleton", "Museum", "Footprint", "Giant", "Tyrannosaurus", "Triceratops", "Stegosaurus", "Raptor", "Extinct", "Pteranodon", "Brachiosaurus", "Excavation", "Amber", "Herbivore", "Carnivore", "Swamp", "Scales", "Egg", "Jurassic"],
		},
		fairytales: {
			name: "Fairy tales",
			words: ["Princess", "King", "Queen", "Dragon", "Witch", "Wizard", "Fairy", "Dwarf", "Giant", "Castle", "Tower", "Crown", "Wand", "Unicorn", "Frog", "Mirror", "Forest", "Apple", "Carriage", "Knight", "Goblin", "Elf", "Spell", "Potion", "Curse", "Wish", "Troll", "Beanstalk", "Slipper", "Wolf"],
		},
		ocean: {
			name: "Under the sea",
			words: ["Shark", "Whale", "Dolphin", "Jellyfish", "Octopus", "Starfish", "Shell", "Coral", "Crab", "Seahorse", "Seal", "Turtle", "Diver", "Submarine", "Reef", "Wave", "Seaweed", "Pearl", "Lobster", "Squid", "Stingray", "Shrimp", "Urchin", "Eel", "Pufferfish", "Snorkel", "Fin", "Plankton", "Clam", "Anemone"],
		},
		weather: {
			name: "Weather",
			words: ["Sunshine", "Rainbow", "Snowflake", "Wind", "Storm", "Lightning", "Thunder", "Cloud", "Fog", "Hail", "Frost", "Tornado", "Heat", "Cold", "Drizzle", "Dew", "Hurricane", "Thermometer", "Ice", "Breeze", "Puddle", "Umbrella", "Drought", "Blizzard", "Forecast", "Mist", "Monsoon", "Sleet", "Gust", "Climate"],
		},
		body: {
			name: "Body",
			words: ["Head", "Eye", "Nose", "Mouth", "Tooth", "Tongue", "Neck", "Shoulder", "Arm", "Hand", "Finger", "Thumb", "Belly", "Back", "Leg", "Knee", "Foot", "Toe", "Heart", "Hair", "Elbow", "Lungs", "Brain", "Stomach", "Cheek", "Chin", "Brow", "Lips", "Navel", "Heel", "Ankle", "Muscle", "Wrist", "Skin"],
		},
		clothes: {
			name: "Clothes",
			words: ["Pants", "Shirt", "Jacket", "Hat", "Scarf", "Sock", "Boots", "Dress", "Skirt", "Sweater", "Glove", "Belt", "Cap", "Blouse", "Vest", "Pajamas", "Swimsuit", "Tie", "Sandal", "Hoodie", "Raincoat", "Shorts", "Jeans", "Slippers", "Sneakers", "Bikini", "Apron", "Mittens", "Uniform", "Overalls"],
		},
		vehicles: {
			name: "Vehicles",
			words: ["Bus", "Train", "Bicycle", "Scooter", "Motorcycle", "Tractor", "Digger", "Crane", "Airplane", "Helicopter", "Ship", "Rocket", "Taxi", "Firetruck", "Ambulance", "Tram", "Carriage", "Balloon", "Sailboat", "Submarine", "Van", "Camper", "Gondola", "Ferry", "Canoe", "Unicycle", "Skateboard", "Tricycle", "Stroller", "Yacht"],
		},
		winter: {
			name: "Winter",
			words: ["Snowman", "Sled", "Ski", "Icicle", "Mittens", "Scarf", "Fireplace", "Candle", "Cookie", "Present", "Pinecone", "Star", "Angel", "Reindeer", "Bell", "Gingerbread", "Cocoa", "Igloo", "Penguin", "Skates", "Snowball", "Advent", "Stocking", "Wishlist", "Frost", "Wreath", "Sleigh", "Mistletoe", "Snowflake", "Ornament"],
		},
		spooky: {
			name: "Spooky",
			words: ["Ghost", "Pumpkin", "Witch", "Broom", "Bat", "Cobweb", "Vampire", "Mummy", "Skeleton", "Candle", "Moon", "Owl", "Cat", "Costume", "Candy", "Spooky", "Potion", "Cauldron", "Lantern", "Monster", "Zombie", "Graveyard", "Shadow", "Werewolf", "Fog", "Haunted", "Crow", "Goosebumps", "Spider", "Coffin"],
		},
		party: {
			name: "Birthday party",
			words: ["Candle", "Present", "Balloon", "Party", "Guests", "Games", "Music", "Dancing", "Confetti", "Invitation", "Lemonade", "Surprise", "Ribbon", "Muffin", "Song", "Friends", "Cupcake", "Wrapping", "Streamer", "Wish", "Birthday", "Crown", "Scavenger", "Pizza", "Popcorn", "Laughter", "Photos", "Sparkler", "Card", "Celebrate"],
		},
		circus: {
			name: "Circus",
			words: ["Clown", "Tent", "Acrobat", "Juggler", "Magician", "Lion", "Elephant", "Horse", "Trapeze", "Tightrope", "Drum", "Popcorn", "Applause", "Ringmaster", "Unicycle", "Costume", "Ticket", "Poodle", "Spotlight", "Cannon", "Curtain", "Audience", "Tamer", "Stilts", "Firebreather", "Trailer", "Trampoline", "Seal", "Sawdust", "Jester"],
		},
		knights: {
			name: "Knights",
			words: ["Knight", "Castle", "Sword", "Shield", "Armor", "Helmet", "Lance", "Horse", "Tournament", "Moat", "Drawbridge", "Tower", "Banner", "Crest", "King", "Princess", "Squire", "Dungeon", "Wall", "Dragon", "Feast", "Crossbow", "Catapult", "Throne", "Chainmail", "Visor", "Jester", "Blacksmith", "Battlement", "Torch"],
		},
		insects: {
			name: "Creepy crawlies",
			words: ["Bumblebee", "Wasp", "Ant", "Ladybug", "Butterfly", "Caterpillar", "Dragonfly", "Mosquito", "Cricket", "Grasshopper", "Spider", "Snail", "Earthworm", "Beetle", "Firefly", "Moth", "Flea", "Tick", "Centipede", "Hornet", "Termite", "Cocoon", "Larva", "Scorpion", "Aphid", "Wings", "Stinkbug", "Slug", "Weevil", "Silkworm"],
		},
		farm: {
			name: "Farm",
			words: ["Cow", "Pig", "Sheep", "Goat", "Horse", "Chicken", "Rooster", "Duck", "Goose", "Donkey", "Dog", "Cat", "Tractor", "Barn", "Stable", "Hay", "Milk", "Field", "Fence", "Farmer", "Corn", "Wheat", "Calf", "Lamb", "Foal", "Pitchfork", "Eggs", "Pasture", "Scarecrow", "Orchard"],
		},
		jungle: {
			name: "Jungle",
			words: ["Monkey", "Tiger", "Parrot", "Snake", "Gorilla", "Sloth", "Toucan", "Jaguar", "Vine", "Crocodile", "Frog", "Panther", "Elephant", "Leopard", "Rhino", "Chameleon", "Banana", "Rainforest", "Waterfall", "Hippo", "Hummingbird", "Orchid", "Anteater", "Chimpanzee", "Okapi", "Tapir", "Mango", "Cocoa", "Python", "Canopy"],
		},
		kitchen: {
			name: "Kitchen",
			words: ["Pot", "Pan", "Spoon", "Fork", "Knife", "Plate", "Cup", "Bowl", "Stove", "Oven", "Fridge", "Whisk", "Sieve", "Ladle", "Scale", "Blender", "Toaster", "Sink", "Recipe", "Apron", "Kettle", "Glass", "Mug", "Grater", "Lid", "Microwave", "Dishwasher", "Napkin", "Tray", "Freezer", "Spatula"],
		},
		camping: {
			name: "Camping",
			words: ["Tent", "Lantern", "Campfire", "Flashlight", "Backpack", "Hike", "Map", "Compass", "Forest", "Lake", "Marshmallow", "Hammock", "Stove", "Stars", "Firewood", "Owl", "Cabin", "Canoe", "Trail", "Mosquito", "Blanket", "Bedroll", "Binoculars", "Fishing", "Picnic", "Kayak", "Tarp", "Clearing", "Creek", "Matches"],
		},
		sweets: {
			name: "Sweets",
			words: ["Chocolate", "Candy", "Lollipop", "Gummies", "Sundae", "Cookie", "Cupcake", "Muffin", "Waffle", "Licorice", "Pudding", "Popcorn", "Bubblegum", "Jam", "Honey", "Donut", "Caramel", "Cream", "Brownie", "Marshmallow", "Nougat", "Marzipan", "Meringue", "Milkshake", "Pancake", "Sprinkles", "Toffee", "Fudge", "Truffle", "Popsicle", "Sorbet"],
		},
		feelings: {
			name: "Feelings",
			words: ["Joy", "Happiness", "Love", "Courage", "Fear", "Anger", "Sadness", "Pride", "Curiosity", "Hope", "Calm", "Fun", "Wonder", "Boredom", "Jealousy", "Gratitude", "Trust", "Friendship", "Surprise", "Kindness", "Shame", "Pity", "Patience", "Excitement", "Homesick", "Shyness", "Relief", "Worry", "Delight"],
		},
		detective: {
			name: "Detective",
			words: ["Magnifier", "Clue", "Riddle", "Mystery", "Secret", "Detective", "Fingerprint", "Suspect", "Witness", "Alibi", "Code", "Notebook", "Flashlight", "Footprint", "Evidence", "Hideout", "Key", "Safe", "Camera", "Disguise", "Spy", "Cipher", "Theft", "Case", "Inspector", "Motive", "Thief", "Lock", "Trail", "Badge"],
		},
	},
};

function pickWordForms(words, maxLength) {
	return words
		.map((word) => word.split("/"))
		.filter((forms) => forms.every((form) => form.length <= maxLength))
		.map((forms) => forms[Math.floor(Math.random() * forms.length)]);
}
