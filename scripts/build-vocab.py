#!/usr/bin/env python3
"""
BeauVocab Data Pipeline
Combines FrequencyWords, word2word translations, and Lexique3 linguistic data
to generate a vocabulary JSON dataset with ~5000 words.
"""

import json
import os
import re
import csv
import hashlib
import random
from pathlib import Path
from collections import defaultdict

import requests
from word2word import Word2word

SCRIPT_DIR = Path(__file__).parent
PROJECT_DIR = SCRIPT_DIR.parent
OUTPUT_DIR = PROJECT_DIR / "src" / "data" / "generated"
CACHE_DIR = SCRIPT_DIR / ".cache"

CACHE_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

FREQ_URL = "https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/fr/fr_50k.txt"
LEXIQUE_URL = "http://www.lexique.org/databases/Lexique383/Lexique383.tsv"

ULTRA_BASIC = {
    "le", "la", "les", "de", "du", "des", "un", "une", "et", "est",
    "en", "que", "qui", "dans", "ce", "il", "elle", "je", "tu", "nous",
    "vous", "ils", "elles", "on", "ne", "pas", "plus", "se", "sa", "son",
    "au", "aux", "avec", "pour", "sur", "par", "mais", "ou", "où",
    "si", "tout", "bien", "très", "aussi", "comme", "quand", "alors",
    "non", "oui", "ça", "là", "ici", "être", "avoir", "faire", "dire",
    "aller", "voir", "savoir", "pouvoir", "vouloir", "venir", "devoir",
    "falloir", "a", "ai", "as", "avons", "avez", "ont", "suis", "es",
    "sommes", "êtes", "sont", "été", "eu", "fait", "dit", "va", "vas",
    "vais", "sera", "serai", "peut", "peux", "veut", "veux", "dois",
    "doit", "faut", "sait", "sais", "voit", "vois", "met", "mis",
    "me", "te", "lui", "leur", "y", "mon", "ma", "mes", "ton",
    "ta", "tes", "notre", "votre", "nos", "vos", "leurs", "ces",
    "cette", "cet", "cela", "ceci", "dont", "car", "ni", "donc",
    "j", "l", "d", "n", "s", "c", "m", "t", "qu",
    "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix",
    "onze", "douze", "treize", "quatorze", "quinze", "seize", "vingt",
    "trente", "quarante", "cinquante", "cent", "mille", "million",
    "premier", "première", "deuxième", "troisième", "dernier", "dernière",
    "petit", "petite", "grand", "grande", "bon", "bonne",
    "même", "autre", "tous", "toute", "toutes", "tout",
    "encore", "déjà", "jamais", "rien", "personne",
    "moi", "toi", "soi", "eux",
    "peu", "beaucoup", "trop", "assez", "moins", "autant",
    "avant", "après", "pendant", "depuis", "entre",
    "sous", "vers", "chez", "sans", "contre",
    "comment", "pourquoi", "combien", "quoi",
    "chaque", "quelque", "aucun", "aucune", "certain", "certaine",
    "parce", "lorsque", "puisque",
    "vraiment", "seulement", "maintenant", "aujourd",
    "hier", "demain", "fois",
    "jour", "nuit", "an", "année", "mois", "semaine", "heure", "minute",
    "homme", "femme", "enfant", "fils", "fille",
    "monde", "vie", "temps", "chose", "coup",
    "main", "tête", "oeil", "yeux", "coeur",
    "pays", "ville", "maison", "rue", "porte",
    "eau", "terre", "air", "feu",
    "nom", "mot", "voix",
    "quelqu", "quelques", "plusieurs", "quel", "quelle",
    "ceux", "celle", "celles",
    "ainsi", "tandis", "afin", "lors",
    "tel", "telle", "tels", "telles",
    "alors", "ensuite", "donc", "cependant", "pourtant", "néanmoins",
    "ici", "ailleurs", "partout", "dehors", "dedans",
    "dessus", "dessous", "devant", "derrière",
    # Common conjugations that should not appear as standalone vocab
    "étais", "était", "étaient", "étiez", "étions",
    "avais", "avait", "avaient", "aviez", "avions",
    "fais", "faites", "faisons", "faisait", "faisais",
    "disais", "disait", "disaient",
    "allais", "allait", "allaient", "allons", "allez",
    "venais", "venait", "venaient", "venez", "venons",
    "pouvais", "pouvait", "pouvaient", "pouvez", "pouvons",
    "voulais", "voulait", "voulaient", "voulez", "voulons",
    "devais", "devait", "devaient", "devez", "devons",
    "savais", "savait", "savaient", "savez", "savons",
    "voyais", "voyait", "voyaient", "voyez", "voyons",
    "mettais", "mettait", "mettaient", "mettez", "mettons",
    "prenais", "prenait", "prenaient", "prenez", "prenons",
    "donnais", "donnait", "donnaient", "donnez", "donnons",
    "prend", "prends", "prennent",
    "donne", "donnes", "donnent",
    "parle", "parles", "parlent",
    "passe", "passes", "passent",
    "reste", "restes", "restent",
    "trouve", "trouves", "trouvent",
    "croit", "crois", "croient",
    "tient", "tiens", "tiennent",
    "sort", "sors", "sortent",
    "part", "pars", "partent",
    "serait", "serais", "seraient",
    "aurait", "aurais", "auraient",
    "ferait", "ferais", "feraient",
    "pourrait", "pourrais", "pourraient",
    "devrait", "devrais", "devraient",
    "voudrait", "voudrais", "voudraient",
}

SKIP_POS = {"ONO", "PRE:det", "ART:def", "ART:ind", "PRO:per", "PRO:rel", "PRO:dem", "PRO:ind"}

# Words that should be filtered out even if frequent (particles, function words, abbreviations)
SKIP_WORDS = {
    "oh", "ah", "hein", "hé", "eh", "ha", "ho", "mm", "euh", "bah",
    "ok", "ouais", "nan", "ben", "bof", "pff", "chut", "psst",
    "hum", "hem", "mhm", "ugh", "wow", "wah", "yep",
    "re", "ex", "cf", "vs", "etc", "pr", "dr", "mr", "mme",
}

# ── Topic classification ───────────────────────────────────────────

TOPIC_RULES = {
    "food-groceries": {
        "words": {
            "manger", "cuisine", "repas", "nourriture", "aliment", "fruit",
            "légume", "viande", "poisson", "pain", "fromage", "lait", "beurre",
            "sucre", "sel", "café", "thé", "bière", "vin", "soupe", "salade",
            "riz", "gâteau", "dessert", "cuire", "bouillir", "rôtir", "goût",
            "saveur", "assiette", "fourchette", "couteau", "cuillère", "verre",
            "tasse", "restaurant", "menu", "recette", "ingrédient", "épice",
            "huile", "chocolat", "crème", "oeuf", "farine", "pomme", "orange",
            "banane", "tomate", "carotte", "oignon", "ail", "poulet", "boeuf",
            "porc", "apéritif", "boisson", "jus", "céréale", "biscuit",
            "confiture", "cuisiner", "nourrir", "affamer", "goûter", "avaler",
            "mâcher", "digérer", "servir", "pâtisserie", "boulangerie",
            "plat", "entrée", "sauce", "champignon", "chou", "haricot",
            "poire", "fraise", "cerise", "citron", "raisin", "noix",
            "saucisse", "jambon", "agneau", "canard", "crevette",
            "pâte", "pizza", "tartine", "yaourt", "soif", "faim",
        },
    },
    "healthcare": {
        "words": {
            "médecin", "docteur", "hôpital", "maladie", "malade", "santé",
            "médicament", "pharmacie", "douleur", "fièvre", "sang", "blessure",
            "soigner", "guérir", "infirmier", "chirurgie", "vaccin", "virus",
            "symptôme", "diagnostic", "traitement", "urgence", "allergie",
            "rhume", "grippe", "toux", "opération", "consultation",
            "ordonnance", "clinique", "patient", "médical", "dose",
            "comprimé", "pilule", "piqûre", "injection", "bandage",
            "fracture", "cicatrice", "infection", "inflammation",
            "respirer", "saigner", "vomir", "transpirer", "éternuer",
            "grossesse", "accouchement", "ambulance", "dentiste",
            "opticien", "prescription", "analyse", "radiographie",
        },
    },
    "work-office": {
        "words": {
            "travail", "emploi", "bureau", "entreprise", "société", "patron",
            "collègue", "réunion", "projet", "client", "contrat", "salaire",
            "carrière", "profession", "métier", "poste", "candidature",
            "entretien", "formation", "stage", "embaucher", "licencier",
            "congé", "horaire", "comptable", "directeur", "gérant",
            "secrétaire", "gestionnaire", "informatique", "budget", "rapport",
            "productif", "efficace", "compétence", "qualification",
            "promotion", "démission", "retraite", "syndicat", "grève",
            "industrie", "commerce", "usine", "atelier", "chantier",
            "artisan", "ouvrier", "employé", "fonctionnaire",
            "responsable", "chef", "équipe", "réussir", "échouer",
        },
    },
    "housing-apartment": {
        "words": {
            "appartement", "loyer", "locataire", "propriétaire", "bail",
            "chambre", "salon", "salle", "bain", "toilette",
            "meuble", "lit", "table", "chaise", "armoire", "étagère",
            "mur", "plafond", "plancher", "fenêtre", "escalier",
            "chauffage", "électricité", "clé", "serrure", "robinet",
            "déménager", "emménager", "louer", "rénover", "réparer",
            "balcon", "terrasse", "garage", "cave", "grenier",
            "ménage", "nettoyer", "laver", "ranger", "jardiner",
            "toit", "cheminée", "ascenseur", "couloir", "entrée",
            "rideau", "tapis", "lampe", "miroir", "coussin",
            "poubelle", "aspirateur", "lave-vaisselle",
        },
    },
    "immigration-pr": {
        "words": {
            "immigration", "immigrant", "visa", "passeport", "permis",
            "résidence", "citoyenneté", "formulaire", "demande", "dossier",
            "document", "certificat", "traduction", "interprète",
            "frontière", "douane", "consulat", "ambassade",
            "intégration", "francisation", "séjour", "étranger",
            "réfugié", "exil", "naturalisation", "expatrié",
        },
    },
    "social-smalltalk": {
        "words": {
            "ami", "amitié", "parent", "frère", "soeur",
            "mari", "époux", "épouse", "voisin", "inviter", "fête",
            "anniversaire", "cadeau", "conversation", "bavard",
            "rencontre", "présenter", "plaisir", "bienvenue",
            "féliciter", "souhaiter", "remercier", "excuse",
            "mariage", "fiançailles", "divorce", "naissance",
            "baptême", "funérailles", "cérémonie", "célébration",
            "accueillir", "saluer", "embrasser", "serrer",
            "accompagner", "raccompagner", "rendre visite",
        },
    },
    "emotions": {
        "words": {
            "content", "heureux", "triste", "colère", "peur", "joie",
            "amour", "aimer", "détester", "espérer", "craindre",
            "inquiet", "surpris", "déçu", "fier", "jaloux", "gêné",
            "confiance", "courage", "patience", "frustré", "ennuyer",
            "stressé", "calme", "nerveux", "excité", "soulagé",
            "pleurer", "sourire", "soupirer", "crier",
            "anxieux", "déprimé", "nostalgique", "enthousiaste",
            "satisfait", "mécontent", "furieux", "terrifié",
            "honte", "fierté", "tendresse", "compassion",
            "regretter", "pardonner", "réconforter", "consoler",
            "passion", "désir", "bonheur", "malheur", "souffrir",
            "rêver", "espoir", "désespoir", "sentiment",
        },
    },
    "transport": {
        "words": {
            "voiture", "autobus", "métro", "train", "avion", "vélo",
            "conduire", "rouler", "gare", "aéroport", "station",
            "billet", "trajet", "route", "autoroute", "essence",
            "stationnement", "embouteillage", "piéton", "trottoir",
            "taxi", "traverser", "arrêt", "vitesse",
            "camion", "moto", "bateau", "navire", "hélicoptère",
            "vol", "décollage", "atterrissage", "passager",
            "conducteur", "chauffeur", "pilote", "circulation",
            "feu", "panneau", "carrefour", "pont", "tunnel",
            "pneu", "moteur", "frein", "volant", "ceinture",
        },
    },
    "shopping": {
        "words": {
            "magasin", "boutique", "acheter", "vendre", "prix",
            "argent", "monnaie", "payer", "gratuit", "cher",
            "rabais", "solde", "facture", "caisse", "reçu",
            "taille", "essayer", "échanger", "rembourser",
            "marché", "centre", "commercial", "commande",
            "livraison", "emballage", "catalogue", "vitrine",
            "dépenser", "économiser", "marchander", "négocier",
            "carte", "crédit", "bourse", "portefeuille",
        },
    },
    "weather": {
        "words": {
            "météo", "pluie", "neige", "soleil", "vent",
            "nuage", "orage", "tempête", "verglas", "froid", "chaud",
            "température", "degré", "gel", "glace", "brouillard",
            "pleuvoir", "neiger", "briller", "souffler", "geler",
            "humide", "sec", "doux", "frais", "tiède",
            "averse", "éclair", "tonnerre", "inondation", "sécheresse",
            "printemps", "été", "automne", "hiver", "saison",
            "climat", "prévision",
        },
    },
    "education": {
        "words": {
            "école", "université", "cours", "étudiant", "professeur",
            "apprendre", "étudier", "examen", "diplôme", "leçon",
            "classe", "bibliothèque", "livre", "cahier", "stylo",
            "lire", "écrire", "calculer", "recherche", "mémoire",
            "connaissance", "matière", "science", "histoire",
            "mathématique", "littérature", "philosophie", "note",
            "réussir", "échouer", "corriger", "réviser", "enseigner",
            "dictionnaire", "grammaire", "vocabulaire", "langue",
        },
    },
    "nature": {
        "words": {
            "arbre", "fleur", "forêt", "montagne", "rivière", "lac",
            "mer", "océan", "plage", "jardin", "parc", "animal",
            "chien", "chat", "oiseau", "herbe", "feuille", "pierre",
            "étoile", "lune", "ciel", "soleil", "île", "colline",
            "vallée", "désert", "jungle", "campagne", "paysage",
            "cheval", "vache", "mouton", "cochon", "poule", "lapin",
            "papillon", "abeille", "fourmi", "serpent", "poisson",
            "planter", "pousser", "fleurir", "récolter", "cultiver",
            "sauvage", "naturel", "environnement", "écologie",
        },
    },
    "technology": {
        "words": {
            "ordinateur", "téléphone", "internet", "courriel", "site",
            "application", "écran", "clavier", "souris", "réseau",
            "logiciel", "programme", "données", "fichier",
            "numérique", "cellulaire", "tablette", "imprimante",
            "brancher", "télécharger", "installer", "connecter",
            "batterie", "chargeur", "caméra", "vidéo", "photo",
            "robotique", "intelligence", "artificiel",
        },
    },
    "legal-admin": {
        "words": {
            "loi", "droit", "avocat", "juge", "tribunal", "police",
            "règle", "amende", "assurance", "impôt", "taxe",
            "banque", "compte", "prêt", "hypothèque",
            "signature", "notaire", "procès", "accusé", "témoin",
            "crime", "vol", "prison", "punir", "condamner",
            "gouvernement", "ministre", "député", "élection", "voter",
            "politique", "constitution", "règlement", "décision",
        },
    },
    "travel": {
        "words": {
            "voyage", "touriste", "hôtel", "réservation", "bagage",
            "valise", "guide", "visite", "monument",
            "musée", "excursion", "souvenir", "photographier",
            "itinéraire", "destination", "croisière", "camping",
            "randonnée", "explorer", "découvrir", "aventure",
            "passeport", "douane", "embarquement",
        },
    },
    "body-appearance": {
        "words": {
            "corps", "visage", "cheveux", "barbe", "poids",
            "mince", "gros", "fort", "faible", "jeune", "vieux",
            "beau", "joli", "laid", "élégant", "vêtement", "habit",
            "chemise", "pantalon", "robe", "manteau", "chaussure",
            "chapeau", "lunettes", "bijou", "bras", "jambe",
            "main", "pied", "doigt", "genou", "épaule",
            "dos", "ventre", "poitrine", "cou", "nez", "bouche",
            "oreille", "oeil", "dent", "lèvre", "front", "menton",
            "coiffure", "maquillage", "tatouage", "cicatrice",
            "taille", "silhouette", "forme", "muscler", "maigrir", "grossir",
        },
    },
    "time-schedule": {
        "words": {
            "lundi", "mardi", "mercredi", "jeudi", "vendredi",
            "samedi", "dimanche", "janvier", "février", "mars",
            "avril", "mai", "juin", "juillet", "août", "septembre",
            "octobre", "novembre", "décembre", "calendrier", "agenda",
            "horloge", "montre", "seconde", "siècle", "époque",
            "tôt", "tard", "bientôt", "longtemps", "durée",
            "délai", "échéance", "ponctuel", "retard", "avance",
            "quotidien", "hebdomadaire", "mensuel", "annuel",
            "passé", "présent", "futur", "ancien", "moderne",
        },
    },
}

# Build lookup: word -> topic
WORD_TO_TOPIC = {}
for topic, data in TOPIC_RULES.items():
    for w in data["words"]:
        WORD_TO_TOPIC[w] = topic

# ── Example sentence templates ─────────────────────────────────────

NOUN_TEMPLATES_M = [
    ("J'ai besoin d'un {word}.", "I need a {english}."),
    ("Le {word} est important.", "The {english} is important."),
    ("Où est le {word}?", "Where is the {english}?"),
    ("C'est un bon {word}.", "It's a good {english}."),
    ("Je cherche le {word}.", "I'm looking for the {english}."),
    ("Il y a un {word} ici.", "There's a {english} here."),
    ("Le {word} fonctionne bien.", "The {english} works well."),
    ("J'ai trouvé un {word}.", "I found a {english}."),
]

NOUN_TEMPLATES_F = [
    ("J'ai besoin d'une {word}.", "I need a {english}."),
    ("La {word} est importante.", "The {english} is important."),
    ("Où est la {word}?", "Where is the {english}?"),
    ("C'est une bonne {word}.", "It's a good {english}."),
    ("Je cherche la {word}.", "I'm looking for the {english}."),
    ("Il y a une {word} ici.", "There's a {english} here."),
    ("La {word} fonctionne bien.", "The {english} works well."),
    ("J'ai trouvé une {word}.", "I found a {english}."),
]

VERB_TEMPLATES = [
    ("Je vais {word} demain.", "I'm going to {english} tomorrow."),
    ("Il faut {word}.", "You have to {english}."),
    ("J'aime {word}.", "I like to {english}."),
    ("On devrait {word}.", "We should {english}."),
    ("Tu peux {word}?", "Can you {english}?"),
    ("Je veux {word}.", "I want to {english}."),
    ("Il est important de {word}.", "It's important to {english}."),
]

ADJ_TEMPLATES = [
    ("C'est vraiment {word}.", "It's really {english}."),
    ("C'est trop {word}.", "It's too {english}."),
    ("Je trouve ça {word}.", "I find it {english}."),
    ("Ce n'est pas {word}.", "It's not {english}."),
    ("C'est assez {word}.", "It's quite {english}."),
]

ADV_TEMPLATES = [
    ("Il parle {word}.", "He speaks {english}."),
    ("Elle travaille {word}.", "She works {english}."),
    ("Je comprends {word}.", "I understand {english}."),
    ("Ça va {word}.", "It goes {english}."),
]


def generate_example(word: str, english: str, pos: str, gender: str) -> tuple:
    eng_first = english.split(" / ")[0].strip().lower()

    if pos.startswith("VER") or pos == "verb":
        tmpl = random.choice(VERB_TEMPLATES)
        return tmpl[0].format(word=word), tmpl[1].format(english=eng_first)
    elif pos.startswith("ADJ") or pos == "adjective":
        tmpl = random.choice(ADJ_TEMPLATES)
        return tmpl[0].format(word=word), tmpl[1].format(english=eng_first)
    elif pos.startswith("ADV") or pos == "adverb":
        tmpl = random.choice(ADV_TEMPLATES)
        return tmpl[0].format(word=word), tmpl[1].format(english=eng_first)
    elif pos.startswith("NOM") or pos == "noun":
        if gender in ("f", "fem"):
            tmpl = random.choice(NOUN_TEMPLATES_F)
        else:
            tmpl = random.choice(NOUN_TEMPLATES_M)
        return tmpl[0].format(word=word), tmpl[1].format(english=eng_first)
    else:
        return "", ""


def get_tags_from_topic(topic: str) -> list:
    tag_map = {
        "food-groceries": ["food"],
        "healthcare": ["healthcare"],
        "work-office": ["work"],
        "housing-apartment": ["housing"],
        "immigration-pr": ["immigration", "bureaucracy"],
        "social-smalltalk": ["social"],
        "emotions": ["emotions"],
        "transport": ["transport"],
        "shopping": ["shopping"],
        "weather": ["weather"],
        "education": ["education"],
        "nature": ["nature"],
        "technology": ["technology"],
        "legal-admin": ["bureaucracy"],
        "travel": ["travel"],
        "body-appearance": ["daily-life"],
        "verbs-motion": ["daily-life"],
        "time-schedule": ["daily-life"],
        "daily-essentials": ["daily-life"],
    }
    return tag_map.get(topic, ["daily-life"])


POS_READABLE = {
    "NOM": "noun", "VER": "verb", "ADJ": "adjective",
    "ADV": "adverb", "PRE": "preposition", "CON": "conjunction",
    "AUX": "auxiliary",
}


def download_file(url: str, filename: str) -> Path:
    path = CACHE_DIR / filename
    if path.exists():
        print(f"  [cached] {filename}")
        return path
    print(f"  [downloading] {url}")
    r = requests.get(url, stream=True, timeout=120)
    r.raise_for_status()
    with open(path, "wb") as f:
        for chunk in r.iter_content(chunk_size=8192):
            f.write(chunk)
    print(f"  [saved] {filename} ({path.stat().st_size / 1024:.0f} KB)")
    return path


def make_id(french: str) -> str:
    h = hashlib.md5(french.encode()).hexdigest()[:6]
    return f"g-{h}"


def classify_word(word: str, lemma: str, pos: str, english: str) -> str:
    if word in WORD_TO_TOPIC:
        return WORD_TO_TOPIC[word]
    if lemma in WORD_TO_TOPIC:
        return WORD_TO_TOPIC[lemma]

    eng_lower = english.lower()
    for topic, data in TOPIC_RULES.items():
        for kw in data["words"]:
            if kw in eng_lower:
                return topic

    return "daily-essentials"


# ── Main ────────────────────────────────────────────────────────────

def main():
    random.seed(42)
    print("=" * 60)
    print("BeauVocab Data Pipeline")
    print("=" * 60)

    # Step 1: Frequency list
    print("\n[1/5] Loading frequency list...")
    freq_path = download_file(FREQ_URL, "fr_50k.txt")
    freq_words = []
    with open(freq_path, "r", encoding="utf-8") as f:
        for line in f:
            parts = line.strip().split(" ")
            if len(parts) >= 2:
                word = parts[0].strip()
                try:
                    count = int(parts[1])
                except ValueError:
                    continue
                if word and len(word) > 1:
                    freq_words.append((word.lower(), count))
    print(f"  {len(freq_words)} entries")

    # Step 2: Lexique3
    print("\n[2/5] Loading Lexique3...")
    lex_path = download_file(LEXIQUE_URL, "Lexique383.tsv")
    lexique = {}
    with open(lex_path, "r", encoding="utf-8") as f:
        reader = csv.reader(f, delimiter="\t")
        header = next(reader)
        col = {c: i for i, c in enumerate(header)}
        for row in reader:
            if len(row) < 10:
                continue
            w = row[col.get("ortho", 0)].lower().strip()
            if w and w not in lexique:
                lexique[w] = {
                    "lemma": row[col.get("lemme", 2)].lower().strip(),
                    "pos": row[col.get("cgram", 3)].strip(),
                    "gender": row[col.get("genre", 4)].strip().lower(),
                }
    print(f"  {len(lexique)} entries")

    # Step 3: word2word
    print("\n[3/5] Loading word2word translations...")
    fr2en = Word2word("fr", "en")
    print("  Ready")

    # Step 4: Build vocabulary
    print("\n[4/5] Building vocabulary...")
    seen_lemmas = set()
    candidates = []

    for rank, (word, count) in enumerate(freq_words):
        if word in ULTRA_BASIC or word in SKIP_WORDS:
            continue
        if not word.isalpha() or len(word) < 3 or len(word) > 25:
            continue

        lex = lexique.get(word, {})
        pos = lex.get("pos", "")
        lemma = lex.get("lemma", word)

        if lemma in ULTRA_BASIC or lemma in seen_lemmas:
            continue
        if pos in SKIP_POS:
            continue

        seen_lemmas.add(lemma)
        candidates.append({
            "word": word,
            "lemma": lemma,
            "rank": rank,
            "pos": pos,
            "gender": lex.get("gender", ""),
        })
        if len(candidates) >= 7000:
            break

    print(f"  {len(candidates)} candidates")

    # Load curated words to skip
    curated_french = set()
    curated_path = PROJECT_DIR / "src" / "data" / "vocab.ts"
    if curated_path.exists():
        with open(curated_path, "r") as f:
            for m in re.finditer(r'french:\s*"([^"]+)"', f.read()):
                curated_french.add(m.group(1).lower())
    print(f"  {len(curated_french)} curated words to preserve")

    # Translate and build items
    items = []
    skipped = 0
    for i, c in enumerate(candidates):
        if i % 500 == 0 and i > 0:
            print(f"  {i}/{len(candidates)} processed, {len(items)} items so far...")

        word = c["word"]
        if word in curated_french:
            continue

        try:
            translations = fr2en(word)
            if not translations:
                skipped += 1
                continue
            eng = [t for t in translations[:3] if t and len(t) > 1 and t.lower() != word]
            if not eng:
                skipped += 1
                continue
            english = " / ".join(eng[:2])
        except Exception:
            skipped += 1
            continue

        rank = c["rank"]
        band = "beginner" if rank < 1500 else ("intermediate" if rank < 3500 else "advanced")

        pos_short = c["pos"][:3] if c["pos"] else ""
        pos_label = POS_READABLE.get(pos_short, "")
        topic = classify_word(word, c["lemma"], pos_short, english)
        tags = get_tags_from_topic(topic)

        example, example_tr = generate_example(word, english, c["pos"], c["gender"])

        items.append({
            "id": make_id(word),
            "french": word,
            "english": english,
            "type": "word",
            "rank": rank,
            "difficultyBand": band,
            "tags": tags,
            "isQuebec": False,
            "example": example,
            "exampleTranslation": example_tr,
            "packId": topic,
            "pos": pos_label,
            "gender": c["gender"] if pos_short == "NOM" else "",
        })

        if len(items) >= 5000:
            break

    print(f"  Generated {len(items)} items (skipped {skipped} untranslatable)")

    # Step 5: Write output
    print("\n[5/5] Writing output...")
    bands = {"beginner": [], "intermediate": [], "advanced": []}
    pack_counts = defaultdict(int)

    for item in items:
        bands[item["difficultyBand"]].append(item)
        pack_counts[item["packId"]] += 1

    for band_name, band_items in bands.items():
        band_items.sort(key=lambda x: x["rank"])
        path = OUTPUT_DIR / f"words-{band_name}.json"
        with open(path, "w", encoding="utf-8") as f:
            json.dump(band_items, f, ensure_ascii=False, separators=(",", ":"))
        print(f"  {path.name}: {len(band_items)} items ({path.stat().st_size / 1024:.0f} KB)")

    metadata = {
        "totalGenerated": len(items),
        "bands": {b: len(v) for b, v in bands.items()},
        "packCounts": dict(pack_counts),
    }
    with open(OUTPUT_DIR / "metadata.json", "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\n  Total: {len(items)} words")
    for topic, count in sorted(pack_counts.items(), key=lambda x: -x[1]):
        print(f"    {topic}: {count}")
    print("Done!")


if __name__ == "__main__":
    main()
