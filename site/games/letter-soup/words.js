const WORDS = {
	de: {
		animals: {
			name: "Tiere",
			words: ["Hund", "Katze", "Pferd", "Elefant", "Giraffe", "Löwe", "Tiger", "Zebra", "Affe", "Pinguin", "Delfin", "Hamster", "Igel", "Eule", "Adler", "Fuchs", "Wolf", "Bär", "Hase", "Schlange", "Krokodil", "Papagei", "Schildkröte", "Känguru", "Eichhörnchen"],
		},
		food: {
			name: "Essen",
			words: ["Apfel", "Banane", "Birne", "Erdbeere", "Kirsche", "Pizza", "Nudeln", "Brot", "Käse", "Butter", "Honig", "Suppe", "Salat", "Karotte", "Tomate", "Gurke", "Kartoffel", "Reis", "Schokolade", "Kuchen", "Joghurt", "Müsli", "Pfannkuchen", "Wurst", "Brezel"],
		},
		sports: {
			name: "Sport",
			words: ["Fußball", "Tennis", "Handball", "Schwimmen", "Reiten", "Turnen", "Klettern", "Skifahren", "Rodeln", "Judo", "Karate", "Tanzen", "Radfahren", "Laufen", "Basketball", "Volleyball", "Tischtennis", "Golf", "Eishockey", "Surfen", "Segeln", "Rudern", "Boxen", "Fechten"],
		},
		nature: {
			name: "Natur",
			words: ["Baum", "Blume", "Wald", "Wiese", "Berg", "Fluss", "See", "Meer", "Sonne", "Mond", "Stern", "Wolke", "Regen", "Schnee", "Wind", "Gewitter", "Blatt", "Wurzel", "Stein", "Sand", "Insel", "Vulkan", "Wasserfall", "Tal", "Moos"],
		},
		jobs: {
			name: "Berufe",
			words: ["Bäcker", "Köchin", "Pilotin", "Arzt", "Lehrer", "Gärtnerin", "Tischler", "Friseurin", "Maler", "Förster", "Tierärztin", "Feuerwehr", "Polizist", "Richterin", "Bauer", "Fischer", "Zahnarzt", "Mechaniker", "Astronautin", "Forscher"],
		},
		school: {
			name: "Schule",
			words: ["Heft", "Buch", "Stift", "Lineal", "Radierer", "Schere", "Kleber", "Tafel", "Pause", "Klasse", "Schultasche", "Mathe", "Deutsch", "Englisch", "Musik", "Kunst", "Turnhalle", "Zeugnis", "Ferien", "Hausaufgabe", "Pinsel", "Zirkel", "Atlas", "Globus"],
		},
		space: {
			name: "Weltall",
			words: ["Planet", "Erde", "Mars", "Venus", "Jupiter", "Saturn", "Merkur", "Neptun", "Uranus", "Rakete", "Komet", "Mond", "Sonne", "Stern", "Galaxie", "Astronaut", "Satellit", "Meteor", "Teleskop", "Raumschiff", "Umlaufbahn", "Krater", "Schwerkraft", "Alien"],
		},
		music: {
			name: "Musik",
			words: ["Gitarre", "Klavier", "Geige", "Trommel", "Flöte", "Trompete", "Harfe", "Cello", "Orgel", "Bass", "Lied", "Chor", "Konzert", "Note", "Takt", "Melodie", "Rhythmus", "Band", "Bühne", "Sänger", "Mikrofon", "Xylophon", "Tuba", "Saxophon"],
		},
	},
	en: {
		animals: {
			name: "Animals",
			words: ["Dog", "Cat", "Horse", "Elephant", "Giraffe", "Lion", "Tiger", "Zebra", "Monkey", "Penguin", "Dolphin", "Hamster", "Hedgehog", "Owl", "Eagle", "Fox", "Wolf", "Bear", "Rabbit", "Snake", "Crocodile", "Parrot", "Turtle", "Kangaroo", "Squirrel"],
		},
		food: {
			name: "Food",
			words: ["Apple", "Banana", "Pear", "Strawberry", "Cherry", "Pizza", "Noodles", "Bread", "Cheese", "Butter", "Honey", "Soup", "Salad", "Carrot", "Tomato", "Cucumber", "Potato", "Rice", "Chocolate", "Cake", "Yogurt", "Cereal", "Waffle", "Sausage", "Pretzel"],
		},
		sports: {
			name: "Sports",
			words: ["Soccer", "Tennis", "Handball", "Swimming", "Riding", "Gymnastics", "Climbing", "Skiing", "Sledding", "Judo", "Karate", "Dancing", "Cycling", "Running", "Basketball", "Volleyball", "Golf", "Hockey", "Surfing", "Sailing", "Rowing", "Boxing", "Skating", "Fencing"],
		},
		nature: {
			name: "Nature",
			words: ["Tree", "Flower", "Forest", "Meadow", "Mountain", "River", "Lake", "Sea", "Sun", "Moon", "Star", "Cloud", "Rain", "Snow", "Wind", "Thunder", "Leaf", "Root", "Stone", "Sand", "Island", "Volcano", "Waterfall", "Valley", "Moss"],
		},
		jobs: {
			name: "Jobs",
			words: ["Baker", "Cook", "Pilot", "Doctor", "Teacher", "Gardener", "Carpenter", "Hairdresser", "Painter", "Ranger", "Vet", "Firefighter", "Police", "Judge", "Farmer", "Fisher", "Dentist", "Mechanic", "Astronaut", "Scientist"],
		},
		school: {
			name: "School",
			words: ["Folder", "Book", "Pencil", "Ruler", "Eraser", "Scissors", "Glue", "Board", "Recess", "Class", "Backpack", "Math", "English", "History", "Music", "Art", "Gym", "Report", "Holidays", "Homework", "Brush", "Compass", "Atlas", "Globe", "Desk"],
		},
		space: {
			name: "Space",
			words: ["Planet", "Earth", "Mars", "Venus", "Jupiter", "Saturn", "Mercury", "Neptune", "Uranus", "Rocket", "Comet", "Moon", "Sun", "Star", "Galaxy", "Astronaut", "Satellite", "Meteor", "Telescope", "Spaceship", "Orbit", "Crater", "Gravity", "Alien"],
		},
		music: {
			name: "Music",
			words: ["Guitar", "Piano", "Violin", "Drum", "Flute", "Trumpet", "Harp", "Cello", "Organ", "Bass", "Song", "Choir", "Concert", "Note", "Beat", "Melody", "Rhythm", "Band", "Stage", "Singer", "Microphone", "Xylophone", "Tuba", "Saxophone"],
		},
	},
};
