"use client";

// Generador de Nombres: personas, personajes, empresas, conceptos, apodos o usuarios al azar,
// en español, inglés, latín o neutro (que suene bien en cualquier idioma).
// Tocás un resultado para copiarlo; la estrella lo guarda en el navegador.
// Recuerda lo que ya mostró para no repetirlo en las tandas siguientes.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";
import { useStoredState } from "../components/useStoredState";
import { aBase, aDominio, variantesDominio, verificarDominio, type EstadoDominio } from "./dominio";

type Modo = "personas" | "personajes" | "empresas" | "conceptos" | "apodos" | "usuarios";
type Idioma = "es" | "en" | "la" | "neutro";
type Genero = "todos" | "femenino" | "masculino";

// Un resultado puede traer su significado (los conceptos lo traen, el resto no)
type Resultado = { nombre: string; significado?: string };

type Palabras = {
  femeninos: string[];
  masculinos: string[];
  apellidos: string[];
  animales: string[];
  adjetivos: string[];
  adjetivoPrimero: boolean; // "Swift Fox" vs "Zorro Veloz"
};

const PALABRAS: Record<Idioma, Palabras> = {
  es: {
    femeninos: [
      "Abril", "Agustina", "Alma", "Ana", "Antonella", "Belén", "Bianca", "Camila", "Carla", "Carolina",
      "Catalina", "Clara", "Constanza", "Delfina", "Elena", "Emilia", "Florencia", "Guadalupe", "Isabel",
      "Jazmín", "Josefina", "Julieta", "Lara", "Laura", "Lucía", "Luna", "Malena", "Manuela", "Martina",
      "Micaela", "Milagros", "Mora", "Natalia", "Olivia", "Paula", "Pilar", "Renata", "Rocío", "Sofía",
      "Valentina", "Victoria", "Zoe",
    ],
    masculinos: [
      "Agustín", "Alejandro", "Andrés", "Bautista", "Benjamín", "Bruno", "Carlos", "Diego", "Emiliano",
      "Facundo", "Federico", "Felipe", "Francisco", "Gabriel", "Gonzalo", "Ignacio", "Joaquín", "Juan",
      "Julián", "Lautaro", "Lorenzo", "Lucas", "Manuel", "Mateo", "Matías", "Máximo", "Nicolás", "Pablo",
      "Pedro", "Ramiro", "Santiago", "Santino", "Sebastián", "Thiago", "Tomás", "Valentín",
    ],
    apellidos: [
      "Acosta", "Aguirre", "Álvarez", "Benítez", "Cabrera", "Castro", "Díaz", "Domínguez", "Fernández",
      "Flores", "García", "Giménez", "Gómez", "González", "Gutiérrez", "Herrera", "Juárez", "López",
      "Martín", "Martínez", "Medina", "Molina", "Morales", "Moreno", "Núñez", "Ortiz", "Pereyra", "Pérez",
      "Ramírez", "Ríos", "Rodríguez", "Rojas", "Romero", "Ruiz", "Sánchez", "Sosa", "Suárez", "Torres",
      "Vázquez", "Vega",
    ],
    animales: [
      "Águila", "Búho", "Carpincho", "Castor", "Ciervo", "Colibrí", "Cóndor", "Coyote", "Delfín", "Halcón",
      "Hurón", "Jaguar", "Lince", "Lobo", "Mapache", "Nutria", "Oso", "Panda", "Pingüino", "Puma", "Tapir",
      "Tejón", "Tiburón", "Tigre", "Tucán", "Yaguareté", "Zorro",
    ],
    // Adjetivos que no cambian con el género: "Águila Veloz" y "Lobo Veloz" suenan bien los dos
    adjetivos: [
      "Alegre", "Audaz", "Azul", "Brillante", "Celeste", "Cortés", "Elegante", "Feliz", "Fugaz", "Gentil",
      "Gris", "Grande", "Leal", "Libre", "Noble", "Rebelde", "Salvaje", "Sutil", "Tenaz", "Valiente",
      "Veloz", "Verde", "Voraz",
    ],
    adjetivoPrimero: false,
  },
  en: {
    femeninos: [
      "Abigail", "Amelia", "Avery", "Charlotte", "Chloe", "Claire", "Ella", "Emily", "Evelyn", "Grace",
      "Hannah", "Harper", "Hazel", "Lily", "Madison", "Natalie", "Ruby", "Scarlett", "Sophie", "Violet",
    ],
    masculinos: [
      "Benjamin", "Caleb", "Carter", "Ethan", "Henry", "Jack", "Jacob", "James", "Logan", "Mason",
      "Miles", "Nathan", "Oliver", "Owen", "Ryan", "Samuel", "Wesley", "William", "Wyatt", "Zachary",
    ],
    apellidos: [
      "Anderson", "Baker", "Brooks", "Campbell", "Carter", "Clark", "Collins", "Cooper", "Davis", "Evans",
      "Foster", "Harris", "Hughes", "Johnson", "Miller", "Mitchell", "Parker", "Reed", "Smith", "Taylor",
      "Turner", "Walker", "Ward", "Wilson", "Wright",
    ],
    animales: [
      "Badger", "Bear", "Bison", "Cobra", "Crow", "Eagle", "Falcon", "Fox", "Hawk", "Heron", "Lynx",
      "Moose", "Otter", "Owl", "Panda", "Raven", "Shark", "Tiger", "Wolf", "Wren",
    ],
    adjetivos: [
      "Bold", "Brave", "Bright", "Calm", "Clever", "Cosmic", "Crimson", "Fierce", "Gentle", "Golden",
      "Happy", "Lucky", "Mighty", "Quiet", "Rapid", "Silent", "Silver", "Sneaky", "Swift", "Wild",
    ],
    adjetivoPrimero: true,
  },
  la: {
    // Nombres romanos. Las mujeres llevaban el nombre de familia en femenino (Julia, Livia)
    femeninos: [
      "Antonia", "Aurelia", "Claudia", "Cornelia", "Domitia", "Faustina", "Flavia", "Julia", "Junia",
      "Livia", "Lucilla", "Marcia", "Octavia", "Sabina", "Severa", "Tullia", "Valeria", "Vibia",
    ],
    masculinos: [
      "Aulus", "Decimus", "Gaius", "Gnaeus", "Lucius", "Marcus", "Publius", "Quintus", "Septimus",
      "Servius", "Sextus", "Tiberius", "Titus",
    ],
    // Cognomina que no cambian con el género, así "Livia Seneca" y "Marcus Seneca" valen los dos
    apellidos: [
      "Agricola", "Capito", "Cato", "Cicero", "Cotta", "Dolabella", "Felix", "Fronto", "Galba", "Maro",
      "Naso", "Nerva", "Piso", "Scipio", "Seneca", "Sulla", "Varro",
    ],
    animales: [
      "Apis", "Aquila", "Cervus", "Columba", "Corvus", "Cygnus", "Delphinus", "Draco", "Equus", "Falco",
      "Felis", "Leo", "Lepus", "Lupus", "Lynx", "Noctua", "Passer", "Pavo", "Serpens", "Taurus", "Tigris",
      "Ursus", "Vulpes",
    ],
    adjetivos: [
      "Alba", "Altus", "Ater", "Astra", "Aurum", "Celer", "Clarus", "Felix", "Ferox", "Fortis", "Fulgens",
      "Gravis", "Ignis", "Lux", "Magnus", "Nova", "Nox", "Placidus", "Prima", "Sagax", "Sol", "Tacitus",
      "Vera",
    ],
    adjetivoPrimero: false,
  },
  neutro: {
    // Nombres que existen casi iguales en muchos idiomas, sin acentos
    femeninos: [
      "Ada", "Alma", "Ana", "Clara", "Elena", "Emma", "Eva", "Iris", "Julia", "Laura", "Lea", "Lina",
      "Luna", "Maya", "Mia", "Mila", "Nina", "Nora", "Olivia", "Sara", "Sofia", "Vera", "Zoe",
    ],
    masculinos: [
      "Adam", "Adrian", "Alex", "Daniel", "David", "Elias", "Felix", "Hugo", "Jonas", "Leo", "Liam",
      "Luca", "Marco", "Max", "Milan", "Nico", "Noah", "Oscar", "Samuel", "Simon", "Theo", "Victor",
    ],
    // Apellidos cortos de varios países, fáciles de pronunciar en cualquier lado
    apellidos: [
      "Adler", "Berg", "Castell", "Costa", "Duval", "Ferro", "Hale", "Kaya", "Klein", "Laurent", "Lind",
      "Marin", "Moreau", "Moretti", "Nilsen", "Novak", "Petrov", "Romano", "Rossi", "Sato", "Silva",
      "Stern", "Varga", "Weber",
    ],
    // Animales que se escriben igual en casi todos los idiomas
    animales: [
      "Alpaca", "Beluga", "Bonobo", "Cobra", "Dingo", "Dodo", "Emu", "Gecko", "Iguana", "Jaguar", "Kakapo",
      "Kiwi", "Koala", "Lemur", "Mamba", "Manta", "Okapi", "Orca", "Panda", "Puma", "Quokka", "Tapir",
      "Yak", "Zebu",
    ],
    // Prefijos que se entienden en todo el mundo: "Turbo Koala"
    adjetivos: [
      "Alpha", "Astro", "Cosmo", "Cyber", "Delta", "Disco", "Echo", "Giga", "Hyper", "Laser", "Magma",
      "Mega", "Nano", "Neo", "Ninja", "Nitro", "Nova", "Omega", "Pixel", "Proto", "Radar", "Retro",
      "Robo", "Solar", "Sonic", "Super", "Turbo", "Ultra", "Vector", "Zen",
    ],
    adjetivoPrimero: true,
  },
};

// Conceptos: una palabra que encierra una idea, con su significado.
// A propósito NO están las de siempre (serendipia, ikigai, hygge, saudade, carpe diem...):
// se buscó lo menos gastado.
type Concepto = { palabra: string; significado: string };

const CONCEPTOS: Record<Idioma, Concepto[]> = {
  es: [
    { palabra: "Acendrado", significado: "Puro, sin mancha ni defecto" },
    { palabra: "Acervo", significado: "Los saberes y bienes que comparte un grupo" },
    { palabra: "Acrisolar", significado: "Purificar algo poniéndolo a prueba" },
    { palabra: "Albedrío", significado: "La libertad de decidir" },
    { palabra: "Alborada", significado: "El amanecer; un nuevo comienzo" },
    { palabra: "Albricias", significado: "La alegría (o el regalo) por una buena noticia" },
    { palabra: "Ambrosía", significado: "El manjar de los dioses" },
    { palabra: "Andadura", significado: "El recorrido de un camino" },
    { palabra: "Ápice", significado: "La punta; lo más mínimo" },
    { palabra: "Arcano", significado: "Un secreto muy reservado" },
    { palabra: "Arrebol", significado: "El rojo de las nubes al atardecer" },
    { palabra: "Arrullo", significado: "Un sonido suave que adormece" },
    { palabra: "Atalaya", significado: "Un lugar alto desde donde se vigila a lo lejos" },
    { palabra: "Atisbo", significado: "El primer indicio de algo" },
    { palabra: "Barrunto", significado: "Un presentimiento" },
    { palabra: "Bonanza", significado: "Mar en calma; tiempo de prosperidad" },
    { palabra: "Brizna", significado: "Un fragmento mínimo" },
    { palabra: "Candil", significado: "Una luz humilde de aceite" },
    { palabra: "Céfiro", significado: "Un viento suave" },
    { palabra: "Cellisca", significado: "Temporal de agua y nieve con viento fuerte" },
    { palabra: "Crisálida", significado: "El estado justo antes de transformarse" },
    { palabra: "Desvelo", significado: "El cuidado que se pone en algo o alguien" },
    { palabra: "Duermevela", significado: "El sueño ligero, entre dormido y despierto" },
    { palabra: "Embeleso", significado: "Quedar cautivado por algo" },
    { palabra: "Enjundia", significado: "Lo más sustancioso de algo" },
    { palabra: "Ensimismarse", significado: "Perderse en los propios pensamientos" },
    { palabra: "Entresijo", significado: "Lo oculto, lo interno de algo" },
    { palabra: "Entretiempo", significado: "La época entre el frío y el calor" },
    { palabra: "Escampar", significado: "Dejar de llover" },
    { palabra: "Estela", significado: "El rastro que deja algo al pasar" },
    { palabra: "Fanal", significado: "El farol grande que guía en los puertos" },
    { palabra: "Fragua", significado: "Donde algo se forja con fuego y esfuerzo" },
    { palabra: "Hito", significado: "Una marca que señala un momento importante" },
    { palabra: "Hontanar", significado: "El sitio donde nacen las fuentes" },
    { palabra: "Inefable", significado: "Que no se puede explicar con palabras" },
    { palabra: "Lontananza", significado: "Lo que se ve a lo lejos" },
    { palabra: "Lucero", significado: "Un astro grande y brillante" },
    { palabra: "Mesura", significado: "Moderación" },
    { palabra: "Nimbo", significado: "Una aureola de luz" },
    { palabra: "Orvallo", significado: "Llovizna muy fina" },
    { palabra: "Otear", significado: "Mirar a lo lejos desde lo alto" },
    { palabra: "Plenilunio", significado: "La luna llena" },
    { palabra: "Raigambre", significado: "El arraigo, las raíces de algo" },
    { palabra: "Remanso", significado: "Donde el agua corre en calma" },
    { palabra: "Rescoldo", significado: "La brasa que sigue viva bajo la ceniza" },
    { palabra: "Solaz", significado: "Descanso y placer" },
    { palabra: "Sosiego", significado: "Quietud, calma" },
    { palabra: "Talante", significado: "La disposición con que se encara algo" },
    { palabra: "Tesón", significado: "Constancia firme" },
    { palabra: "Trasluz", significado: "La luz que pasa a través de algo" },
    { palabra: "Venero", significado: "Un manantial; la fuente de algo valioso" },
    { palabra: "Vergel", significado: "Un huerto lleno de flores y frutales" },
    { palabra: "Vislumbre", significado: "Una idea que apenas se alcanza a ver" },
    { palabra: "Zozobra", significado: "La inquietud de no saber qué va a pasar" },
  ],
  en: [
    { palabra: "Apricity", significado: "El calor del sol en invierno" },
    { palabra: "Bedrock", significado: "La roca firme; el fundamento" },
    { palabra: "Bellwether", significado: "Quien marca el rumbo que otros siguen" },
    { palabra: "Benison", significado: "Una bendición" },
    { palabra: "Bourn", significado: "Un límite; un destino" },
    { palabra: "Brio", significado: "Vigor y vivacidad" },
    { palabra: "Cairn", significado: "La pila de piedras que marca un camino" },
    { palabra: "Clarion", significado: "Un llamado claro y fuerte" },
    { palabra: "Cynosure", significado: "El centro de las miradas; antes, la estrella polar" },
    { palabra: "Daybreak", significado: "El amanecer" },
    { palabra: "Embers", significado: "Brasas que siguen encendidas" },
    { palabra: "Errant", significado: "Que anda en busca de aventura" },
    { palabra: "Fathom", significado: "Llegar a comprender algo profundo" },
    { palabra: "Fealty", significado: "Lealtad jurada" },
    { palabra: "Fettle", significado: "Estar en buena forma" },
    { palabra: "Foothold", significado: "El primer apoyo firme" },
    { palabra: "Forbearance", significado: "Paciencia y tolerancia" },
    { palabra: "Gloaming", significado: "La luz del crepúsculo" },
    { palabra: "Gossamer", significado: "Algo finísimo y delicado" },
    { palabra: "Gumption", significado: "Iniciativa y sentido común" },
    { palabra: "Hearth", significado: "El fuego del hogar" },
    { palabra: "Heartwood", significado: "El centro más duro del tronco" },
    { palabra: "Inkling", significado: "Una sospecha leve" },
    { palabra: "Ken", significado: "El alcance de lo que uno sabe" },
    { palabra: "Keystone", significado: "La pieza que sostiene todo" },
    { palabra: "Kindle", significado: "Encender, despertar algo" },
    { palabra: "Kindred", significado: "Afín, del mismo espíritu" },
    { palabra: "Kith", significado: "Los amigos y conocidos de uno" },
    { palabra: "Lambent", significado: "Que brilla suave, como una llama" },
    { palabra: "Lodestar", significado: "La estrella que guía" },
    { palabra: "Mettle", significado: "Temple ante las pruebas" },
    { palabra: "Moxie", significado: "Coraje y determinación" },
    { palabra: "Quiddity", significado: "La esencia de algo" },
    { palabra: "Sillage", significado: "La estela que deja un perfume" },
    { palabra: "Sojourn", significado: "Una estadía de paso" },
    { palabra: "Steadfast", significado: "Firme y leal" },
    { palabra: "Tarn", significado: "Un lago de montaña" },
    { palabra: "Threshold", significado: "El umbral de algo nuevo" },
    { palabra: "Undertow", significado: "La corriente de fondo" },
    { palabra: "Upwell", significado: "Brotar desde abajo" },
    { palabra: "Verve", significado: "Energía y entusiasmo" },
    { palabra: "Waymark", significado: "Una señal en el camino" },
    { palabra: "Wayfarer", significado: "El caminante, quien viaja" },
    { palabra: "Wellspring", significado: "Una fuente inagotable" },
    { palabra: "Wherewithal", significado: "Los medios para hacer algo" },
    { palabra: "Windward", significado: "El lado de donde viene el viento" },
    { palabra: "Wistful", significado: "Nostalgia con un poco de deseo" },
  ],
  la: [
    { palabra: "Ab Initio", significado: "Desde el principio" },
    { palabra: "Ad Fontes", significado: "Volver a las fuentes" },
    { palabra: "Aequanimitas", significado: "Serenidad ante todo" },
    { palabra: "Aequitas", significado: "Justicia, equidad" },
    { palabra: "Alis Volat Propriis", significado: "Vuela con sus propias alas" },
    { palabra: "Anima", significado: "Alma" },
    { palabra: "Audentes Fortuna Iuvat", significado: "La fortuna ayuda a los audaces" },
    { palabra: "Clementia", significado: "Compasión" },
    { palabra: "Concordia", significado: "Armonía; corazones unidos" },
    { palabra: "Constantia", significado: "Firmeza" },
    { palabra: "Diligentia", significado: "Esmero" },
    { palabra: "Dum Spiro Spero", significado: "Mientras respiro, espero" },
    { palabra: "Ex Nihilo", significado: "De la nada" },
    { palabra: "Festina Lente", significado: "Apurate despacio" },
    { palabra: "Fides", significado: "Confianza, lealtad" },
    { palabra: "Fons et Origo", significado: "Fuente y origen" },
    { palabra: "Fortitudo", significado: "Fortaleza" },
    { palabra: "Gaudium", significado: "Alegría profunda" },
    { palabra: "Genius Loci", significado: "El espíritu de un lugar" },
    { palabra: "Gravitas", significado: "Seriedad, peso" },
    { palabra: "Hic et Nunc", significado: "Aquí y ahora" },
    { palabra: "Hilaritas", significado: "Alegría serena" },
    { palabra: "Humanitas", significado: "Humanidad, cultura" },
    { palabra: "Ignis Fatuus", significado: "Fuego fatuo; una ilusión engañosa" },
    { palabra: "Labor Omnia Vincit", significado: "El trabajo todo lo vence" },
    { palabra: "Lacrimae Rerum", significado: "Las lágrimas de las cosas" },
    { palabra: "Libertas", significado: "Libertad" },
    { palabra: "Lumen", significado: "Luz" },
    { palabra: "Nexus", significado: "Vínculo, conexión" },
    { palabra: "Nulla Dies Sine Linea", significado: "Ningún día sin una línea" },
    { palabra: "Nunc Coepi", significado: "Ahora empiezo" },
    { palabra: "Origo", significado: "Origen" },
    { palabra: "Otium", significado: "El tiempo libre para pensar o crear" },
    { palabra: "Pietas", significado: "Deber y devoción" },
    { palabra: "Primum Mobile", significado: "Lo que pone todo en marcha" },
    { palabra: "Prudentia", significado: "Prudencia" },
    { palabra: "Sapientia", significado: "Sabiduría" },
    { palabra: "Semper Ardens", significado: "Siempre ardiendo" },
    { palabra: "Solvitur Ambulando", significado: "Se resuelve caminando" },
    { palabra: "Spes", significado: "Esperanza" },
    { palabra: "Stella Maris", significado: "Estrella del mar; la que guía" },
    { palabra: "Sub Rosa", significado: "En secreto" },
    { palabra: "Sursum Corda", significado: "Arriba los corazones" },
    { palabra: "Temperantia", significado: "Templanza" },
    { palabra: "Terra Incognita", significado: "Tierra desconocida" },
    { palabra: "Ultima Thule", significado: "El confín del mundo conocido" },
    { palabra: "Vertex", significado: "La cima" },
    { palabra: "Virtus", significado: "Valor, excelencia" },
    { palabra: "Vis Vitalis", significado: "Fuerza vital" },
  ],
  // Palabras de otros idiomas que no tienen traducción exacta
  neutro: [
    { palabra: "Aletheia", significado: "Griego antiguo · la verdad que se revela" },
    { palabra: "Arete", significado: "Griego antiguo · la excelencia" },
    { palabra: "Ataraxia", significado: "Griego antiguo · serenidad, nada te perturba" },
    { palabra: "Cafuné", significado: "Portugués · acariciar el pelo de alguien con los dedos" },
    { palabra: "Dépaysement", significado: "Francés · sentirse fuera de lugar lejos de casa" },
    { palabra: "Desenrascanço", significado: "Portugués · arreglárselas improvisando" },
    { palabra: "Eudaimonia", significado: "Griego antiguo · una vida plena" },
    { palabra: "Fingerspitzengefühl", significado: "Alemán · tacto fino para lo delicado" },
    { palabra: "Firgun", significado: "Hebreo · alegrarse de verdad por el logro de otro" },
    { palabra: "Flâneur", significado: "Francés · quien pasea sin rumbo mirando la ciudad" },
    { palabra: "Friluftsliv", significado: "Noruego · la vida al aire libre" },
    { palabra: "Gemütlichkeit", significado: "Alemán · calidez y sensación de pertenencia" },
    { palabra: "Gezellig", significado: "Neerlandés · un ambiente cálido y compartido" },
    { palabra: "Gigil", significado: "Tagalo · ganas irresistibles de apretar algo tierno" },
    { palabra: "Gökotta", significado: "Sueco · levantarse temprano para escuchar a los pájaros" },
    { palabra: "Hózhó", significado: "Navajo · armonía, belleza y equilibrio" },
    { palabra: "Hüzün", significado: "Turco · melancolía compartida" },
    { palabra: "Ichigo Ichie", significado: "Japonés · cada encuentro es único e irrepetible" },
    { palabra: "Jayus", significado: "Indonesio · un chiste tan malo que da risa" },
    { palabra: "Jeong", significado: "Coreano · el vínculo que se forma con el tiempo" },
    { palabra: "Kairos", significado: "Griego antiguo · el momento justo" },
    { palabra: "Kefi", significado: "Griego · alegría desbordante" },
    { palabra: "Kilig", significado: "Tagalo · mariposas en la panza" },
    { palabra: "Ma", significado: "Japonés · el espacio vacío que da sentido a lo que lo rodea" },
    { palabra: "Mana", significado: "Polinesio · fuerza vital" },
    { palabra: "Mångata", significado: "Sueco · el reflejo de la luna en el agua, como un camino" },
    { palabra: "Meriggiare", significado: "Italiano · descansar a la sombra al mediodía" },
    { palabra: "Mono no Aware", significado: "Japonés · la emoción serena ante lo pasajero" },
    { palabra: "Mudita", significado: "Pali · alegrarse por la felicidad ajena" },
    { palabra: "Natsukashii", significado: "Japonés · nostalgia feliz por el pasado" },
    { palabra: "Nunchi", significado: "Coreano · leer el ambiente sin que te lo digan" },
    { palabra: "Philoxenia", significado: "Griego · amor por los extraños; hospitalidad" },
    { palabra: "Pochemuchka", significado: "Ruso · alguien que pregunta todo" },
    { palabra: "Prana", significado: "Sánscrito · aliento, energía vital" },
    { palabra: "Retrouvailles", significado: "Francés · la alegría de reencontrarse" },
    { palabra: "Sabr", significado: "Árabe · paciencia que persevera" },
    { palabra: "Satori", significado: "Japonés · una comprensión repentina" },
    { palabra: "Sehnsucht", significado: "Alemán · anhelo intenso por algo indefinido" },
    { palabra: "Shokunin", significado: "Japonés · quien dedica su vida a perfeccionar un oficio" },
    { palabra: "Sophrosyne", significado: "Griego antiguo · moderación y conocimiento de uno mismo" },
    { palabra: "Sprezzatura", significado: "Italiano · elegancia que parece no costar esfuerzo" },
    { palabra: "Tarab", significado: "Árabe · el éxtasis que provoca la música" },
    { palabra: "Tikkun Olam", significado: "Hebreo · reparar el mundo" },
    { palabra: "Torschlusspanik", significado: "Alemán · miedo a que se acaben las oportunidades" },
    { palabra: "Toska", significado: "Ruso · una angustia del alma sin causa clara" },
    { palabra: "Utepils", significado: "Noruego · la primera cerveza al sol del año" },
    { palabra: "Waldeinsamkeit", significado: "Alemán · la soledad de estar en el bosque" },
    { palabra: "Wu Wei", significado: "Chino · actuar sin forzar" },
    { palabra: "Yuanfen", significado: "Chino · el destino que hace que dos personas se encuentren" },
    { palabra: "Yūgen", significado: "Japonés · una belleza profunda que no se puede explicar" },
  ],
};

// Para mostrar el significado de un concepto también en la lista de guardados
const SIGNIFICADOS = new Map(
  Object.values(CONCEPTOS)
    .flat()
    .map((concepto) => [concepto.palabra, concepto.significado]),
);

// Empresas en español: "Consultora Ceibo". Sustantivo en aposición, así no hay que concordar género
const EMPRESA_TIPOS_ES = [
  "Agencia", "Consultora", "Cooperativa", "Distribuidora", "Ediciones", "Estudio", "Grupo", "Laboratorio",
  "Logística", "Soluciones", "Talleres", "Viveros",
];
const EMPRESA_NOMBRES_ES = [
  "Alero", "Algarrobo", "Aljibe", "Andes", "Atlas", "Aurora", "Austral", "Benteveo", "Bitácora",
  "Brújula", "Calandria", "Cardón", "Ceibo", "Chañar", "Cumbre", "Delta", "Faro", "Horizonte", "Hornero",
  "Lapacho", "Litoral", "Mirador", "Molino", "Norte", "Ombú", "Pampa", "Pampero", "Puerto", "Quebracho",
  "Roble", "Sendero", "Tranquera", "Zonda",
];
const EMPRESA_SIGLAS_ES = ["", "", " S.A.", " S.R.L."];

// Empresas en inglés: palabra compuesta + rubro, "Northbridge Labs"
const EMPRESA_INICIOS_EN = [
  "Bay", "Blue", "Bright", "Cedar", "Clear", "Clover", "Copper", "Elm", "Fair", "Fox", "Gold", "Green",
  "High", "Iron", "Maple", "North", "Oak", "Pine", "Red", "River", "Silver", "Stone", "Sun", "Swift",
  "True", "West", "Wild",
];
const EMPRESA_FINALES_EN = [
  "bridge", "brook", "crest", "dale", "field", "ford", "gate", "harbor", "haven", "hill", "leaf",
  "light", "line", "mark", "mont", "path", "peak", "ridge", "stead", "vale", "well", "wind", "wood",
];
const EMPRESA_TIPOS_EN = [
  "Co.", "Collective", "Group", "Labs", "Partners", "Studio", "Supply", "Systems", "Ventures", "Works",
];

// Empresas en latín: una palabra sola ("Vertex"), un lema ("Lumen et Fides")
// o sustantivo + genitivo ("Porta Solis" = puerta del sol)
const EMPRESA_PALABRAS_LA = [
  "Aequitas", "Arbor", "Aurum", "Axis", "Caelum", "Concordia", "Fabrica", "Fides", "Fortuna", "Lumen",
  "Magna", "Mens", "Nexus", "Novum", "Opus", "Pax", "Prima", "Ratio", "Summa", "Terra", "Ventus",
  "Vertex", "Via", "Virtus", "Vox",
];
const EMPRESA_NUCLEOS_LA = ["Ars", "Domus", "Fons", "Forma", "Lumen", "Opus", "Porta", "Via", "Vox"];
const EMPRESA_GENITIVOS_LA = [
  "Aquae", "Artis", "Caeli", "Lucis", "Maris", "Mentis", "Montis", "Solis", "Terrae", "Venti", "Vitae",
];

// Empresas neutras: marcas inventadas tipo "Novora" o "Lumaria". El prefijo termina en
// consonante, la sílaba del medio (opcional) también, y el sufijo empieza en vocal:
// así siempre se puede pronunciar
const MARCA_PREFIJOS = [
  "Alt", "Aur", "Bel", "Bril", "Cad", "Dar", "Eld", "Fal", "Fen", "Hal", "Hel", "Ith", "Jov", "Kal",
  "Kor", "Lev", "Lum", "Mar", "Mir", "Nex", "Nim", "Nov", "Ond", "Orb", "Pal", "Quin", "Riv", "Sel",
  "Sol", "Tal", "Ter", "Thal", "Val", "Vel", "Ver", "Vir", "Wyn", "Xen", "Zar", "Zen",
];
const MARCA_MEDIOS = ["al", "an", "ar", "el", "en", "er", "il", "in", "or", "os", "ul", "ur"];
const MARCA_SUFIJOS = [
  "a", "ana", "ara", "ax", "ea", "ela", "ent", "enta", "eon", "ex", "ia", "ida", "ino", "io", "ion",
  "is", "ium", "iva", "ix", "on", "ona", "ora", "ova", "ura", "us", "yn",
];

// Personajes: nombres fantásticos por sílabas, no pertenecen a ningún idioma.
// Medios y finales no empiezan con vocal, así no salen choques tipo "Mormaion"
const FANTASIA_INICIOS = [
  "Ae", "Ary", "Bra", "Dra", "Ela", "Ili", "Ka", "Mer", "Ny", "Ro", "Syl", "Tha", "Va", "Ze",
];
const FANTASIA_MEDIOS = ["", "", "dra", "la", "ma", "ri", "the", "ven"];
const FANTASIA_FINALES = ["dor", "lia", "mir", "n", "ne", "ra", "rion", "s", "th", "wyn"];
const LUGARES_ES = [
  "Altamar", "Nieblaverde", "Peñarroja", "Piedraluna", "Robledal", "Torrenegra", "Valdoscuro", "Ventisca",
];
const LUGARES_EN = [
  "Ashford", "Blackmoor", "Frosthollow", "Ironvale", "Ravenhold", "Stormwatch", "Thornwood", "Wintermere",
];
const EPITETOS_EN = ["Bold", "Brave", "Cunning", "Fearless", "Silent", "Unbroken", "Wanderer", "Wise"];
// Genitivos latinos: "Kaelith Noctis" = Kaelith de la noche. No cambian con el género
const EPITETOS_LA = [
  "Ferri", "Ignis", "Lucis", "Lunae", "Maris", "Noctis", "Silvae", "Stellarum", "Tempestatis", "Umbrae",
];

// Dos letras que se repiten pegadas ("Corora", "Dramamir", "Novova") suenan a tartamudeo
const SILABA_REPETIDA = /([a-z]{2})\1/i;

// Cuántos nombres ya mostrados se evitan en las tandas siguientes
const HISTORIAL_MAXIMO = 300;

const CANTIDADES = [1, 5, 10, 20];

const MODOS: { id: Modo; label: string }[] = [
  { id: "personas", label: "Personas" },
  { id: "personajes", label: "Personajes" },
  { id: "empresas", label: "Empresas" },
  { id: "conceptos", label: "Conceptos" },
  { id: "apodos", label: "Apodos" },
  { id: "usuarios", label: "Usuarios" },
];

const IDIOMAS: { id: Idioma; label: string }[] = [
  { id: "es", label: "Español" },
  { id: "en", label: "Inglés" },
  { id: "la", label: "Latín" },
  { id: "neutro", label: "Neutro" },
];

const GENEROS: { id: Genero; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "femenino", label: "Femeninos" },
  { id: "masculino", label: "Masculinos" },
];

// Qué significa "neutro" cambia según el modo: se lo explicamos al usuario
const AYUDA_NEUTRO: Record<Modo, string> = {
  personas: "Nombres que existen en muchos idiomas y apellidos de varios países.",
  personajes: "Nombre y apellido inventados, estilo fantasía.",
  empresas: "Marcas inventadas, sin idioma.",
  conceptos: "Palabras de otros idiomas que no tienen traducción exacta.",
  apodos: "Palabras que se entienden en todo el mundo.",
  usuarios: "Palabras que se entienden en todo el mundo.",
};

const STORAGE_KEY = "generador-nombres-guardados";
const FALLBACK_GUARDADOS: string[] = [];

// Constante fuera del componente: useStoredState necesita identidad estable
function reviveGuardados(raw: unknown): string[] {
  return Array.isArray(raw)
    ? raw.filter((item): item is string => typeof item === "string")
    : FALLBACK_GUARDADOS;
}

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

// Mezcla una copia con Fisher-Yates
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Repite `armar` hasta que salga algo sin sílabas pegadas repetidas
function sinTartamudeo(armar: () => string): string {
  let nombre = armar();
  while (SILABA_REPETIDA.test(nombre)) nombre = armar();
  return nombre;
}

// "Águila" -> "aguila": los usuarios no llevan acentos ni mayúsculas
function sinAcentos(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

// "ka" + "ri" + "th" -> "Karith"
function nombreFantasia(): string {
  const nombre = sinTartamudeo(
    () => pick(FANTASIA_INICIOS) + pick(FANTASIA_MEDIOS) + pick(FANTASIA_FINALES),
  );
  return nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase();
}

// "Lum" + ("ar") + "ia" -> "Lumaria". La sílaba del medio sale la mitad de las veces
function marcaInventada(): string {
  return sinTartamudeo(
    () => pick(MARCA_PREFIJOS) + (Math.random() < 0.5 ? pick(MARCA_MEDIOS) : "") + pick(MARCA_SUFIJOS),
  );
}

type Opciones = { modo: Modo; idioma: Idioma; genero: Genero; dobleApellido: boolean };

function generarPersona({ idioma, genero, dobleApellido }: Opciones): string {
  const palabras = PALABRAS[idioma];
  const pool =
    genero === "femenino"
      ? palabras.femeninos
      : genero === "masculino"
        ? palabras.masculinos
        : [...palabras.femeninos, ...palabras.masculinos];
  const apellido = pick(palabras.apellidos);
  // El doble apellido sólo es costumbre en español
  if (!dobleApellido || idioma !== "es") return `${pick(pool)} ${apellido}`;
  // Evita "Gómez Gómez"
  let segundo = pick(palabras.apellidos);
  while (segundo === apellido) segundo = pick(palabras.apellidos);
  return `${pick(pool)} ${apellido} ${segundo}`;
}

function generarPersonaje(idioma: Idioma): string {
  const nombre = nombreFantasia();
  if (idioma === "neutro") return `${nombre} ${nombreFantasia()}`;
  if (idioma === "es") return `${nombre} de ${pick(LUGARES_ES)}`;
  if (idioma === "la") return `${nombre} ${pick(EPITETOS_LA)}`;
  return Math.random() < 0.5
    ? `${nombre} the ${pick(EPITETOS_EN)}`
    : `${nombre} of ${pick(LUGARES_EN)}`;
}

function generarEmpresa(idioma: Idioma): string {
  if (idioma === "es") {
    return `${pick(EMPRESA_TIPOS_ES)} ${pick(EMPRESA_NOMBRES_ES)}${pick(EMPRESA_SIGLAS_ES)}`;
  }
  if (idioma === "en") {
    return `${pick(EMPRESA_INICIOS_EN)}${pick(EMPRESA_FINALES_EN)} ${pick(EMPRESA_TIPOS_EN)}`;
  }
  if (idioma === "la") {
    const formato = Math.random();
    if (formato < 0.25) return pick(EMPRESA_PALABRAS_LA);
    if (formato < 0.6) return `${pick(EMPRESA_NUCLEOS_LA)} ${pick(EMPRESA_GENITIVOS_LA)}`;
    const primera = pick(EMPRESA_PALABRAS_LA);
    // Evita "Opus et Opus"
    let segunda = pick(EMPRESA_PALABRAS_LA);
    while (segunda === primera) segunda = pick(EMPRESA_PALABRAS_LA);
    return `${primera} et ${segunda}`;
  }
  return marcaInventada();
}

function generarUno(opciones: Opciones): Resultado {
  const { modo, idioma } = opciones;
  if (modo === "personas") return { nombre: generarPersona(opciones) };
  if (modo === "personajes") return { nombre: generarPersonaje(idioma) };
  if (modo === "empresas") return { nombre: generarEmpresa(idioma) };
  if (modo === "conceptos") {
    const concepto = pick(CONCEPTOS[idioma]);
    return { nombre: concepto.palabra, significado: concepto.significado };
  }

  const palabras = PALABRAS[idioma];
  const animal = pick(palabras.animales);
  const adjetivo = pick(palabras.adjetivos);
  if (modo === "apodos") {
    return { nombre: palabras.adjetivoPrimero ? `${adjetivo} ${animal}` : `${animal} ${adjetivo}` };
  }

  // Usuarios: dos formatos alternados para que no salgan todos iguales
  const numero = Math.floor(Math.random() * 100);
  return {
    nombre:
      Math.random() < 0.5
        ? `${sinAcentos(animal)}_${sinAcentos(adjetivo)}${numero}`
        : `${sinAcentos(adjetivo)}${sinAcentos(animal)}${numero}`,
  };
}

// Conceptos es una lista cerrada: se recorre entera antes de repetir.
// Entra: la lista y el historial (el más reciente primero), sale: los que nunca salieron
// o, si ya salieron todos, los que salieron hace más tiempo.
function elegirConceptos(lista: Concepto[], cantidad: number, historial: string[]): Resultado[] {
  const posicion = new Map(historial.map((nombre, index) => [nombre, index]));
  const nuevos = shuffle(lista.filter((c) => !posicion.has(c.palabra)));
  const vistosDeAntes = lista
    .filter((c) => posicion.has(c.palabra))
    .sort((a, b) => posicion.get(b.palabra)! - posicion.get(a.palabra)!);
  return [...nuevos, ...vistosDeAntes]
    .slice(0, cantidad)
    .map((c) => ({ nombre: c.palabra, significado: c.significado }));
}

// Entra: opciones + cuántos + lo ya mostrado, sale: resultados sin repetir.
// Evita lo que ya salió en tandas anteriores; si las combinaciones no alcanzan,
// pasada la mitad de los intentos acepta repetidos de antes (nunca dentro de la misma tanda).
function generarVarios(opciones: Opciones, cantidad: number, historial: string[]): Resultado[] {
  if (opciones.modo === "conceptos") {
    return elegirConceptos(CONCEPTOS[opciones.idioma], cantidad, historial);
  }
  const yaMostrados = new Set(historial);
  const porNombre = new Map<string, Resultado>();
  const intentosMaximos = cantidad * 100;
  for (let intento = 0; porNombre.size < cantidad && intento < intentosMaximos; intento++) {
    const resultado = generarUno(opciones);
    if (!yaMostrados.has(resultado.nombre) || intento > intentosMaximos / 2) {
      porNombre.set(resultado.nombre, resultado);
    }
  }
  return [...porNombre.values()];
}

// Tope de consultas por búsqueda de "sólo .com libres": cuida al registro y evita esperar
// una eternidad en modos donde casi todo está tomado (Personas, Conceptos)
const CONSULTAS_MAXIMAS = 80;

// "Probar un nombre": cuánto esperar a que el usuario deje de tipear y cada cuánto refrescar
const ESPERA_TIPEO_MS = 400;
const REFRESCO_DOMINIOS_MS = 30000;

type Busqueda = {
  opciones: Opciones;
  cantidad: number;
  historial: string[];
  verificar: (nombre: string) => Promise<EstadoDominio>;
  alAvanzar: (encontrados: Resultado[]) => void;
  sigueVigente: () => boolean; // false si el usuario ya pidió otra tanda
};

// Entra: lo mismo que generarVarios, sale: sólo nombres con el .com libre.
// Genera candidatos de a tandas, los consulta y se queda con los libres hasta juntar `cantidad`.
async function buscarConDominioLibre({
  opciones,
  cantidad,
  historial,
  verificar,
  alAvanzar,
  sigueVigente,
}: Busqueda): Promise<{ encontrados: Resultado[]; errores: number }> {
  const encontrados: Resultado[] = [];
  const probados = new Set(historial);
  let consultas = 0;
  let errores = 0;
  while (encontrados.length < cantidad && consultas < CONSULTAS_MAXIMAS) {
    const pedir = Math.min((cantidad - encontrados.length) * 2, CONSULTAS_MAXIMAS - consultas);
    const tanda = generarVarios(opciones, pedir, [...probados]).filter(
      (r) => !probados.has(r.nombre) && aDominio(r.nombre) !== null,
    );
    if (tanda.length === 0) break; // no quedan combinaciones sin probar
    tanda.forEach((r) => probados.add(r.nombre));
    consultas += tanda.length;

    const estados = await Promise.all(tanda.map((r) => verificar(r.nombre)));
    if (!sigueVigente()) break;
    tanda.forEach((r, i) => {
      if (estados[i] === "error") errores++;
      if (estados[i] === "libre" && encontrados.length < cantidad) encontrados.push(r);
    });
    alAvanzar([...encontrados]);
  }
  return { encontrados, errores };
}

export default function GeneradorNombres() {
  const [modo, setModo] = useState<Modo>("personas");
  const [idioma, setIdioma] = useState<Idioma>("es");
  const [genero, setGenero] = useState<Genero>("todos");
  const [dobleApellido, setDobleApellido] = useState(false);
  const [cantidad, setCantidad] = useState(5);
  // Se genera en handlers y no en render: si fuera en render, el HTML prerenderado
  // y el cliente sacarían nombres distintos (mismatch de hidratación)
  const [resultados, setResultados] = useState<Resultado[]>([]);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [guardados, setGuardados] = useStoredState(STORAGE_KEY, FALLBACK_GUARDADOS, reviveGuardados);
  // Lo ya mostrado, el más reciente primero. Ref y no state: no se dibuja, sólo se consulta al generar
  const historialRef = useRef<string[]>([]);

  // .com de cada resultado, por dominio
  const [estadosDominio, setEstadosDominio] = useState<Record<string, EstadoDominio>>({});
  const [soloLibres, setSoloLibres] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  // Cada tanda tiene un número: si llega la respuesta de una búsqueda vieja, se descarta
  const busquedaRef = useRef(0);

  function recordar(nuevos: Resultado[]) {
    const nombresNuevos = new Set(nuevos.map((r) => r.nombre));
    historialRef.current = [
      ...nombresNuevos,
      ...historialRef.current.filter((nombre) => !nombresNuevos.has(nombre)),
    ].slice(0, HISTORIAL_MAXIMO);
  }

  // Consulta un dominio y va reflejando su estado en pantalla
  function seguirDominio(dominio: string): Promise<EstadoDominio> {
    setEstadosDominio((prev) =>
      prev[dominio] === undefined || prev[dominio] === "error"
        ? { ...prev, [dominio]: "verificando" }
        : prev,
    );
    return verificarDominio(dominio).then((estado) => {
      setEstadosDominio((prev) => ({ ...prev, [dominio]: estado }));
      return estado;
    });
  }

  function verificar(nombre: string): Promise<EstadoDominio> {
    const dominio = aDominio(nombre);
    return dominio === null ? Promise.resolve("error") : seguirDominio(dominio);
  }

  // Probar un nombre propio: lo que el usuario escribe y la base que se consultó
  const [nombrePropio, setNombrePropio] = useState("");
  const [baseConsultada, setBaseConsultada] = useState<string | null>(null);
  const probarRef = useRef<HTMLElement>(null);
  const esperaTipeoRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function probarNombre(nombre: string) {
    clearTimeout(esperaTipeoRef.current);
    if (nombre.trim() === "") {
      setBaseConsultada(null);
      return;
    }
    // "quinarion.com" -> "quinarion": si pegan un dominio, se ignora la terminación
    const sinTerminacion = /^[^\s.]+\.[a-z.]+$/i.test(nombre.trim())
      ? nombre.trim().split(".")[0]
      : nombre;
    const base = aBase(sinTerminacion);
    setBaseConsultada(base);
    if (base === "") return;
    variantesDominio(base).forEach((grupo) => grupo.dominios.forEach(seguirDominio));
  }

  // Consulta sola cuando el usuario deja de tipear, sin tener que apretar nada
  function alTipear(nombre: string) {
    setNombrePropio(nombre);
    clearTimeout(esperaTipeoRef.current);
    esperaTipeoRef.current = setTimeout(() => probarNombre(nombre), ESPERA_TIPEO_MS);
  }

  // Desde un resultado: lo carga en "Probar un nombre". En pantallas chicas el panel
  // queda abajo, así que llevamos la vista; en anchas ya está a la vista, al costado
  function verMasDominios(nombre: string) {
    setNombrePropio(nombre);
    probarNombre(nombre);
    if (!window.matchMedia("(min-width: 1024px)").matches) {
      probarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // Refresco periódico del panel: un dominio libre puede dejar de estarlo.
  // Mantiene el estado anterior hasta tener uno nuevo (sin parpadeo) y no pisa con errores.
  // Se saltea con la pestaña en segundo plano, para no consultar de gusto.
  useEffect(() => {
    if (!baseConsultada) return;
    const intervalo = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      variantesDominio(baseConsultada).forEach((grupo) =>
        grupo.dominios.forEach((dominio) =>
          verificarDominio(dominio, true).then((estado) => {
            if (estado !== "error") setEstadosDominio((prev) => ({ ...prev, [dominio]: estado }));
          }),
        ),
      );
    }, REFRESCO_DOMINIOS_MS);
    return () => clearInterval(intervalo);
  }, [baseConsultada]);

  function generar(cambios: Partial<Opciones & { cantidad: number; soloLibres: boolean }> = {}) {
    const { cantidad: pedidos = cantidad, soloLibres: solo = soloLibres, ...cambiosOpciones } = cambios;
    const opciones: Opciones = { modo, idioma, genero, dobleApellido, ...cambiosOpciones };
    const busqueda = ++busquedaRef.current;
    setCopiado(null);
    setAviso(null);

    if (!solo) {
      const nuevos = generarVarios(opciones, pedidos, historialRef.current);
      recordar(nuevos);
      setResultados(nuevos);
      setBuscando(false);
      nuevos.forEach((r) => verificar(r.nombre));
      return;
    }

    const sigueVigente = () => busquedaRef.current === busqueda;
    setResultados([]);
    setBuscando(true);
    buscarConDominioLibre({
      opciones,
      cantidad: pedidos,
      historial: historialRef.current,
      verificar,
      alAvanzar: (encontrados) => {
        if (sigueVigente()) setResultados(encontrados);
      },
      sigueVigente,
    }).then(({ encontrados, errores }) => {
      if (!sigueVigente()) return;
      recordar(encontrados);
      setBuscando(false);
      if (encontrados.length >= pedidos) return;
      if (encontrados.length === 0 && errores > 0) {
        setAviso("No se pudo consultar el registro de .com. Revisá la conexión y probá de nuevo.");
      } else {
        setAviso(
          `Encontré ${encontrados.length} de ${pedidos} con el .com libre: en este modo casi todo está tomado. ` +
            "Empresas o Personajes en Neutro tienen muchos más libres.",
        );
      }
    });
  }

  function copiar(texto: string) {
    navigator.clipboard.writeText(texto);
    setCopiado(texto);
    setTimeout(() => setCopiado((actual) => (actual === texto ? null : actual)), 1500);
  }

  function toggleGuardado(nombre: string) {
    setGuardados(
      guardados.includes(nombre)
        ? guardados.filter((g) => g !== nombre)
        : [nombre, ...guardados],
    );
  }

  const todosLosResultados = resultados.map((r) => r.nombre).join("\n");

  const chipClass = (activo: boolean) =>
    `py-2.5 rounded-xl text-sm font-semibold transition-colors ${
      activo
        ? "bg-yellow-500/15 text-yellow-800 dark:text-yellow-300"
        : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
    }`;

  // Estado de un dominio como etiqueta; si falló, un botón para reintentar
  const etiquetaDominio = (dominio: string) => {
    const estado = estadosDominio[dominio];
    if (estado === "verificando") {
      return <span className="text-gray-400 animate-pulse">verificando…</span>;
    }
    if (estado === "libre") {
      return (
        <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
          libre
        </span>
      );
    }
    if (estado === "ocupado") {
      return (
        <span className="px-1.5 py-0.5 rounded-md bg-gray-500/15 text-gray-600 dark:text-gray-400 font-semibold">
          ocupado
        </span>
      );
    }
    if (estado === "error") {
      return (
        <button
          onClick={() => seguirDominio(dominio)}
          className="px-1.5 py-0.5 rounded-md bg-yellow-500/15 text-yellow-800 dark:text-yellow-300 font-semibold hover:bg-yellow-500/25"
        >
          no se pudo verificar · reintentar
        </button>
      );
    }
    return null;
  };

  const gruposConsultados = baseConsultada ? variantesDominio(baseConsultada) : [];
  const dominiosConsultados = gruposConsultados.flatMap((grupo) => grupo.dominios);
  const libresConsultados = dominiosConsultados.filter((d) => estadosDominio[d] === "libre").length;
  const pendientesConsultados = dominiosConsultados.filter(
    (d) => estadosDominio[d] === undefined || estadosDominio[d] === "verificando",
  ).length;

  const estrella = (lleno: boolean) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill={lleno ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );

  return (
    <>
      {/* Fondos decorativos */}
      <div className="fixed inset-0 bg-grid pointer-events-none opacity-50" />
      <div className="fixed inset-0 bg-gradient-to-b from-transparent via-transparent to-gray-50 dark:to-gray-950 pointer-events-none" />

      {/* Celular: una columna (flex) y el orden lo dan las clases order-*.
          Desde lg: generador a la izquierda y "Probar un nombre" fijo a la derecha */}
      <main className="relative flex-1 px-6 py-10 max-w-2xl lg:max-w-6xl mx-auto w-full flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-x-8 lg:items-start lg:content-start">
        <header className="flex items-center justify-between mb-10 lg:col-span-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors group"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:-translate-x-0.5 transition-transform">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Volver
          </Link>
          <ThemeToggle />
        </header>

        <div className="mb-8 animate-fade-in lg:col-span-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-yellow-500 to-orange-600 text-white shadow-lg shadow-yellow-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
              <path d="M7 7h.01" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Generador de Nombres
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Personas, personajes, empresas, conceptos y más, en varios idiomas.
          </p>
        </div>

        {/* Columna izquierda. En celular es "contents": sus hijos se ordenan junto al panel */}
        <div className="contents lg:block lg:col-start-1 lg:row-start-3 lg:min-w-0">
        <div className="order-1 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          {/* Modo */}
          <div className="grid grid-cols-3 gap-2 mb-5">
            {MODOS.map((opcion) => (
              <button
                key={opcion.id}
                onClick={() => {
                  setModo(opcion.id);
                  generar({ modo: opcion.id });
                }}
                className={chipClass(modo === opcion.id)}
              >
                {opcion.label}
              </button>
            ))}
          </div>

          {/* Idioma */}
          <div className="mb-5">
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
              Idioma
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {IDIOMAS.map((opcion) => (
                <button
                  key={opcion.id}
                  onClick={() => {
                    setIdioma(opcion.id);
                    generar({ idioma: opcion.id });
                  }}
                  className={chipClass(idioma === opcion.id)}
                >
                  {opcion.label}
                </button>
              ))}
            </div>
            {idioma === "neutro" && (
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{AYUDA_NEUTRO[modo]}</p>
            )}
          </div>

          {modo === "personas" && (
            <div className="mb-5">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                Nombres
              </label>
              <div className="grid grid-cols-3 gap-2">
                {GENEROS.map((opcion) => (
                  <button
                    key={opcion.id}
                    onClick={() => {
                      setGenero(opcion.id);
                      generar({ genero: opcion.id });
                    }}
                    className={chipClass(genero === opcion.id)}
                  >
                    {opcion.label}
                  </button>
                ))}
              </div>
              {idioma === "es" && (
                <label className="flex items-center gap-3 cursor-pointer mt-3">
                  <input
                    type="checkbox"
                    checked={dobleApellido}
                    onChange={() => {
                      setDobleApellido(!dobleApellido);
                      generar({ dobleApellido: !dobleApellido });
                    }}
                    className="w-4 h-4 rounded accent-yellow-600"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Dos apellidos
                  </span>
                </label>
              )}
            </div>
          )}

          <div className="mb-6">
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
              Cantidad
            </label>
            <div className="grid grid-cols-4 gap-2">
              {CANTIDADES.map((valor) => (
                <button
                  key={valor}
                  onClick={() => {
                    setCantidad(valor);
                    generar({ cantidad: valor });
                  }}
                  className={`${chipClass(cantidad === valor)} tabular-nums`}
                >
                  {valor}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-3 cursor-pointer mt-3">
              <input
                type="checkbox"
                checked={soloLibres}
                onChange={() => {
                  setSoloLibres(!soloLibres);
                  generar({ soloLibres: !soloLibres });
                }}
                className="w-4 h-4 rounded accent-yellow-600"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Sólo con .com libre
              </span>
            </label>
          </div>

          <button
            onClick={() => generar()}
            className="w-full py-4 rounded-2xl bg-gradient-to-br from-yellow-500 to-orange-600 text-white text-lg font-bold shadow-lg hover:shadow-yellow-500/30 active:scale-[0.98] transition-all"
          >
            Generar
          </button>
        </div>

        {/* Resultados */}
        {(resultados.length > 0 || buscando || aviso !== null) && (
          <div className="order-3 mt-6 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40 animate-fade-in">
            {buscando && (
              <p className="mb-4 text-sm text-gray-600 dark:text-gray-400 animate-pulse">
                Buscando nombres con el .com libre… {resultados.length} de {cantidad}
              </p>
            )}
            {aviso !== null && (
              <p className="mb-4 p-3 rounded-xl bg-yellow-500/10 text-sm text-yellow-800 dark:text-yellow-300">
                {aviso}
              </p>
            )}
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-medium text-yellow-800/70 dark:text-yellow-300/70 uppercase tracking-wider">
                Tocá uno para copiarlo
              </p>
              {resultados.length > 1 && (
                <div className="flex gap-4">
                  <button
                    onClick={() => copiar(todosLosResultados)}
                    className="text-xs font-semibold text-yellow-700 dark:text-yellow-300 hover:underline"
                  >
                    {copiado === todosLosResultados ? "¡Copiados!" : "Copiar todos"}
                  </button>
                  <TelegramButton variant="link" getText={() => todosLosResultados} />
                </div>
              )}
            </div>
            {/* Desde 10, dos columnas que se llenan de arriba a abajo (1-5 | 6-10).
                columns y no grid, para respetar ese orden sin calcular filas */}
            <ul className={`-mb-2 ${resultados.length >= 10 ? "sm:columns-2 sm:gap-2" : ""}`}>
              {resultados.map(({ nombre, significado }) => {
                const dominio = aDominio(nombre);
                return (
                <li key={nombre} className="flex items-center gap-2 mb-2 break-inside-avoid">
                  <div
                    className={`flex-1 min-w-0 rounded-xl border transition-colors ${
                      copiado === nombre
                        ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                        : "bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-500/10 dark:to-orange-500/10 border-yellow-200 dark:border-yellow-500/30 text-gray-900 dark:text-gray-100 hover:border-yellow-400 dark:hover:border-yellow-500/60"
                    }`}
                  >
                    <button
                      onClick={() => copiar(nombre)}
                      className={`block w-full text-left px-4 pt-3 ${dominio === null ? "pb-3" : "pb-1"}`}
                    >
                      <span className={`block font-semibold break-words ${modo === "usuarios" ? "font-mono" : ""}`}>
                        {copiado === nombre ? "¡Copiado!" : nombre}
                      </span>
                      {significado !== undefined && (
                        <span className="block mt-0.5 text-sm text-gray-600 dark:text-gray-400">
                          {significado}
                        </span>
                      )}
                    </button>
                    {dominio !== null && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 pb-3 text-xs">
                        <button
                          onClick={() => copiar(dominio)}
                          title="Copiar dominio"
                          className="font-mono text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 break-all text-left"
                        >
                          {copiado === dominio ? "¡Copiado!" : dominio}
                        </button>
                        {etiquetaDominio(dominio)}
                        <button
                          onClick={() => verMasDominios(nombre)}
                          className="ml-auto text-yellow-700 dark:text-yellow-300 hover:underline"
                        >
                          más dominios
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => toggleGuardado(nombre)}
                    aria-label={guardados.includes(nombre) ? "Quitar de guardados" : "Guardar"}
                    className={`shrink-0 p-3 rounded-xl transition-colors ${
                      guardados.includes(nombre)
                        ? "text-yellow-500"
                        : "text-gray-400 hover:text-yellow-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`}
                  >
                    {estrella(guardados.includes(nombre))}
                  </button>
                </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Guardados */}
        {guardados.length > 0 && (
          <div className="order-4 mt-6 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Guardados ({guardados.length})
              </h2>
              <div className="flex gap-4">
                <button
                  onClick={() => copiar(guardados.join("\n"))}
                  className="text-xs font-semibold text-yellow-700 dark:text-yellow-300 hover:underline"
                >
                  {copiado === guardados.join("\n") ? "¡Copiados!" : "Copiar todos"}
                </button>
                <TelegramButton variant="link" getText={() => guardados.join("\n")} />
                <button
                  onClick={() => setGuardados(FALLBACK_GUARDADOS)}
                  className="text-xs font-semibold text-gray-500 hover:text-red-600 dark:hover:text-red-400"
                >
                  Borrar
                </button>
              </div>
            </div>
            <ul className="flex flex-wrap gap-2">
              {guardados.map((nombre) => (
                <li
                  key={nombre}
                  title={SIGNIFICADOS.get(nombre)}
                  className="inline-flex items-center gap-1 pl-3 pr-1 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-sm text-gray-800 dark:text-gray-200"
                >
                  <button onClick={() => copiar(nombre)} className="font-medium">
                    {copiado === nombre ? "¡Copiado!" : nombre}
                  </button>
                  <button
                    onClick={() => toggleGuardado(nombre)}
                    aria-label={`Quitar ${nombre}`}
                    className="p-1 rounded text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="order-5 mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Tip: no repite lo que ya te mostró hasta agotar las opciones. Los dominios se consultan en vivo en los
          registros oficiales (RDAP). Los guardados quedan en este navegador.
        </div>
        </div>

        {/* Probar un nombre propio */}
        <aside
          ref={probarRef}
          className="order-2 mt-6 scroll-mt-6 lg:mt-0 lg:col-start-2 lg:row-start-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 shadow-xl shadow-gray-200/40 dark:shadow-black/40"
        >
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Probar un nombre
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
            Escribí el tuyo y te digo qué dominios tiene libres. Se actualiza solo cada 30 s.
          </p>
          {/* Sin botón: consulta sola al dejar de tipear. Enter consulta en el acto */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              probarNombre(nombrePropio);
            }}
          >
            <input
              type="text"
              value={nombrePropio}
              onChange={(e) => alTipear(e.target.value)}
              placeholder="Ej: Quinarion"
              aria-label="Nombre a probar"
              className="w-full px-4 py-3 rounded-xl text-base font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 transition-all"
            />
          </form>

          {baseConsultada === "" && (
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Escribí un nombre con letras o números.
            </p>
          )}

          {gruposConsultados.length > 0 && (
            <div className="mt-5 animate-fade-in">
              <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
                {pendientesConsultados > 0
                  ? `Consultando… ${dominiosConsultados.length - pendientesConsultados} de ${dominiosConsultados.length}`
                  : `${libresConsultados} de ${dominiosConsultados.length} libres`}
              </p>
              {gruposConsultados.map((grupo) => (
                <div key={grupo.titulo} className="mb-4 last:mb-0">
                  <p className="text-xs font-medium text-yellow-800/70 dark:text-yellow-300/70 uppercase tracking-wider mb-2">
                    {grupo.titulo}
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                    {grupo.dominios.map((dominio) => (
                      <li
                        key={dominio}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
                          estadosDominio[dominio] === "libre"
                            ? "border-emerald-500/40 bg-emerald-500/5"
                            : "border-gray-200 dark:border-gray-800"
                        }`}
                      >
                        <button
                          onClick={() => copiar(dominio)}
                          title="Copiar dominio"
                          className="font-mono text-sm text-gray-800 dark:text-gray-200 hover:underline break-all text-left"
                        >
                          {copiado === dominio ? "¡Copiado!" : dominio}
                        </button>
                        {etiquetaDominio(dominio)}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </aside>
      </main>
    </>
  );
}
