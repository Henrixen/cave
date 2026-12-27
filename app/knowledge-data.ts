// Curated, indicative learning content. Styles depend on producer, climate and winemaking.
export type GrapeInfo={name:string;type:string;country:string;notes:string[];desc:string;profile:number[]};
const red=(name:string,country:string,notes:string[],desc:string,body:number,acid=4,tannin=3):GrapeInfo=>({name,type:"Rød",country,notes,desc,profile:[body,acid,1,tannin]});
const white=(name:string,country:string,notes:string[],desc:string,body=3,acid=4,sweetness=1):GrapeInfo=>({name,type:"Hvit",country,notes,desc,profile:[body,acid,sweetness,1]});
export const extraGrapes:GrapeInfo[]=[
 red("Xinomavro","Hellas",["Kirsebær","Tomat","Rose","Urter"],"Nordgresk drue med høy syre og tydelige tanniner, særlig kjent fra Naoussa og Amyndeon.",3,5,5),
 red("Agiorgitiko","Hellas",["Kirsebær","Plomme","Krydder"],"Druen bak rød Nemea. Fra saftige og myke til strukturerte, fatlagrede viner.",4,3,3),
 red("Cinsault","Frankrike",["Jordbær","Kirsebær","Blomster"],"Middelhavsdrue med saftig rød frukt og ofte moderate tanniner. Viktig også i libanesiske blandinger.",2,3,2),
 red("Touriga Franca","Portugal",["Bjørnebær","Rose","Krydder"],"En sentral blandingsdrue i Douro og portvin, med farge, struktur og floral frukt.",4,3,4),
 red("Tinta Roriz","Portugal",["Plomme","Kirsebær","Krydder"],"Portugisisk navn på Tempranillo; brukes i både tørre rødviner og portvin.",4,3,4),
 red("Jaen","Portugal",["Bringebær","Kirsebær","Blomster"],"Kjent fra Dão; samme drue som Mencía. Gir ofte aromatisk rød frukt.",3,4,3),
 red("Graciano","Spania",["Solbær","Fiol","Krydder"],"Aromatisk og syrefrisk Rioja-drue som kan gi struktur og lagringspotensial i blandinger.",4,5,4),
 white("Moschofilero","Hellas",["Rose","Sitrus","Blomster"],"Aromatisk drue med rosa skall som oftest gir lys, frisk hvitvin, særlig fra Mantinia.",2,5),
 white("Aidani","Hellas",["Blomster","Sitrus","Steinfrukt"],"Aromatisk gresk drue, blant annet brukt i blandinger på Santorini.",3,3),
 white("Athiri","Hellas",["Sitron","Blomster","Eple"],"Lys gresk drue som ofte bidrar med mildere, floral frukt i blandinger.",2,3),
 white("Obaideh","Libanon",["Eple","Nøtter","Urter"],"Lokal libanesisk hvitvinsdrue som brukes til både stille vin og arak. Uttrykket varierer med vinmakingen.",4,2),
 white("Merwah","Libanon",["Sitrus","Nøtter","Blomster"],"Tradisjonell libanesisk hvitvinsdrue, brukt alene og i blandinger.",3,4),
 white("Torrontés","Argentina",["Rose","Appelsinblomst","Sitrus"],"Svært aromatisk argentinsk hvitvinsdrue. Vanligvis tørr, selv om duften kan oppleves søt.",3,3),
 white("Loureiro","Portugal",["Blomster","Lime","Eple"],"Aromatisk, frisk drue fra Vinho Verde, brukt både alene og i blandinger.",2,5),
 white("Arinto","Portugal",["Sitron","Eple","Mineraler"],"Portugisisk drue med høy syre, fra friske unge viner til mer lagringsdyktige utgaver.",3,5),
 white("Encruzado","Portugal",["Sitrus","Blomster","Nøtter"],"Hvitvinsdrue fra Dão, ofte med god struktur og egnet til både ståltank og fat.",4,4),
 white("Xarel·lo","Spania",["Eple","Sitrus","Urter"],"Viktig drue i Cava, der den gir struktur og friskhet. Brukes også til stille vin.",3,4),
 white("Parellada","Spania",["Eple","Blomster","Sitron"],"En tradisjonell Cava-drue, ofte fra høyere vinmarker, med lett, floral karakter.",2,4),
 white("Silvaner","Tyskland",["Eple","Urter","Jord"],"Særlig kjent fra Franken, med tørr, ofte jordlig og strukturert stil.",3,3),
 white("Müller-Thurgau","Tyskland",["Eple","Blomster","Muskat"],"Gir ofte lett, myk og aromatisk hvitvin, vanligvis til tidlig konsum.",2,2),
 white("Pinot Blanc","Frankrike",["Eple","Pære","Mandel"],"Kjent som Weissburgunder i Tyskland og Pinot Bianco i Italia. Ofte mild og frisk, med diskret frukt.",3,3),

 red("Schiava","Italia",["Jordbær","Bringebær","Mandel"],"Lys, delikat vin fra Alto Adige, ofte med lett kropp og myke tanniner.",1,3,1),
 red("Gamay","Frankrike",["Jordbær","Kirsebær","Bringebær","Fiol"],"Fruktig og frisk drue som er særlig kjent fra Beaujolais.",2,4,2),
 red("Bobal","Spania",["Bjørnebær","Plomme","Urter"],"Mørk, syrefrisk drue, særlig fra Utiel-Requena i Valencia.",3,4,4),
 red("Carménère","Frankrike / Chile",["Plomme","Solbær","Paprika","Krydder"],"Karakteristiske grønne toner og mørk frukt; i dag særlig forbundet med Chile.",3,3,3),
 red("Carignan","Spania / Frankrike",["Kirsebær","Bjørnebær","Urter","Krydder"],"Middelhavsdrue med frisk syre og tanniner, brukt i både blandinger og en-drueviner.",3,4,4),
 red("Mencía","Spania",["Kirsebær","Bringebær","Fiol","Skifer"],"Nordvestspansk drue som kan kombinere røde bær, friskhet og mineralske assosiasjoner.",3,4,3),
 red("Negroamaro","Italia",["Plomme","Bjørnebær","Urter","Lakris"],"Sør-italiensk drue fra Puglia, ofte med mørke bær og urteaktig finish.",3,3,3),
 red("Barbera","Italia",["Kirsebær","Plomme","Bringebær"],"Piemonte-drue med høy syre, saftig frukt og relativt moderate tanniner.",3,5,2),
 red("Montepulciano","Italia",["Plomme","Bjørnebær","Lakris"],"Blå drue kjent fra Abruzzo, ofte med mørk frukt og rund tekstur.",3,3,3),
 red("Zinfandel","Kroatia / USA",["Bjørnebær","Bringebær","Kanel","Pepper"],"Også kjent som Primitivo. Gir ofte moden frukt, krydder og fylde.",4,3,3),
 red("Nero d’Avola","Italia",["Plomme","Kirsebær","Lakris"],"Siciliansk drue med moden mørk frukt og varm karakter.",4,3,4),
 red("Aglianico","Italia",["Bjørnebær","Svart kirsebær","Lær","Urter"],"Styrke, syre og tanniner preger mange viner fra Campania og Basilicata.",5,5,5),
 red("Malbec","Frankrike / Argentina",["Plomme","Bjørnebær","Fiol","Sjokolade"],"Ofte mørk og fyldig; Cahors og Mendoza gir ulike tolkninger.",5,3,4),
 red("Pinotage","Sør-Afrika",["Plomme","Bjørnebær","Røyk"],"Sør-afrikansk drue med mørke fruktnoter og ofte fyldig struktur.",5,3,4),
 red("Petit Verdot","Frankrike",["Solbær","Fiol","Pepper"],"Senmodnende Bordeaux-drue som kan bidra med farge, tannin og blomsterpreg.",5,4,5),
 red("Mourvèdre","Spania / Frankrike",["Bjørnebær","Plomme","Lær","Pepper"],"Kjent som Monastrell i Spania. Mørk, kraftig og ofte krydret.",5,3,5),
 red("Touriga Nacional","Portugal",["Bjørnebær","Solbær","Fiol"],"Viktig portugisisk drue, både i tørre røde viner og portvin.",5,4,5),
 red("Petite Sirah","Frankrike / USA",["Blåbær","Bjørnebær","Pepper"],"Også kalt Durif, gir vanligvis dyp farge og markerte tanniner.",5,4,5),
 red("Sagrantino","Italia",["Bjørnebær","Plomme","Lær"],"Umbrisk drue med kraftig tanninstruktur, særlig fra Montefalco.",5,4,5),
 red("Tannat","Frankrike / Uruguay",["Solbær","Plomme","Lakris"],"Kraftig, tanninrik drue kjent fra Madiran og Uruguay.",5,4,5),
 red("Dolcetto","Italia",["Kirsebær","Plomme","Mandel"],"Piemonte-drue med saftig mørk frukt og ofte litt bitter finish.",3,3,3),
 red("Corvina","Italia",["Kirsebær","Urter","Mandel"],"En viktig drue i Valpolicella, fra lette viner til Amarone og Recioto.",3,4,2),
 red("Pinot Meunier","Frankrike",["Eple","Pære","Røde bær"],"En av de viktigste druene i Champagne; bidrar ofte med frukt og rundhet.",3,4,2),
 red("Brachetto","Italia",["Jordbær","Bringebær","Rose"],"Aromatisk piemontesisk drue, kjent fra søte, ofte musserende viner.",2,4,1),
 white("Aligoté","Frankrike",["Sitron","Eple","Kalk"],"Frisk og vanligvis lett Bourgogne-drue.",2,5),
 white("Albariño","Spania",["Sitron","Grapefrukt","Fersken","Saltpreg"],"Frisk, aromatisk drue fra blant annet Rías Baixas.",2,5),
 white("Pinot Gris","Frankrike / Italia",["Pære","Eple","Fersken"],"Fra lett og tørr Pinot Grigio til fyldigere, krydrede Alsace-viner.",3,3),
 white("Chenin Blanc","Frankrike",["Eple","Kvede","Honning","Sitrus"],"Høy syre og stor stilbredde, fra tørre og musserende til søte viner.",3,5,2),
 white("Viognier","Frankrike",["Aprikos","Fersken","Appelsinblomst"],"Aromatisk og ofte fyldig drue, særlig kjent fra Condrieu.",4,2),
 white("Gewürztraminer","Frankrike / Italia",["Litchi","Rose","Krydder"],"Intens blomster- og fruktaroma; både tørre og søtere utgaver finnes.",4,2,2),
 white("Sémillon","Frankrike",["Sitron","Honning","Voks","Aprikos"],"Viktig i tørr hvit Bordeaux og botrytispreget Sauternes.",4,3,2),
 white("Grüner Veltliner","Østerrike",["Grønt eple","Sitron","Hvit pepper","Urter"],"Vanligvis tørr og frisk med karakteristisk pepperpreg.",3,5),
 white("Muscadelle","Frankrike",["Blomster","Drue","Honning"],"Aromatisk drue brukt i enkelte hvite Bordeaux-blandinger.",3,3,2),
 white("Moscato","Italia",["Drue","Appelsinblomst","Fersken","Aprikos"],"Muscat-familien gir tydelig drue- og blomsteraroma. Kjent fra Moscato d’Asti.",2,3,4),
 white("Vermentino","Italia",["Sitron","Grapefrukt","Urter","Mandel"],"Middelhavsdrue med friskhet og ofte urtepreget finish.",3,4),
 white("Marsanne","Frankrike",["Pære","Honning","Mandel"],"Fyldig hvit Rhône-drue som kan utvikle nøttepreg med alder.",4,3),
 white("Roussanne","Frankrike",["Pære","Urter","Honning","Blomster"],"Aromatisk drue i hvite Rhône-viner, ofte i blanding med Marsanne.",4,4),
 white("Glera","Italia",["Pære","Eple","Blomster"],"Hoveddruen i Prosecco. Typisk frisk, lett og fruktig.",2,4),
 white("Macabeo","Spania",["Eple","Sitron","Mandel"],"Også kjent som Viura; brukt i hvit Rioja og Cava.",3,4),
 white("Garganega","Italia",["Pære","Sitron","Mandel"],"Hoveddrue i Soave, ofte med sitrus og diskret mandelpreg.",3,4),
 white("Assyrtiko","Hellas",["Sitron","Grapefrukt","Saltpreg","Flint"],"Syrefrisk gresk drue, særlig kjent fra Santorini.",3,5),
 white("Melon de Bourgogne","Frankrike",["Sitron","Eple","Saltpreg"],"Hoveddruen i Muscadet med frisk, lett og ofte maritim karakter.",2,4),
 white("Fiano","Italia",["Pære","Hasselnøtt","Honning","Urter"],"Sør-italiensk drue som kan gi fyldige, aromatiske og strukturerte hvitviner.",4,4),
];

export const canonicalGrape=(value:string)=>({
 "garnacha":"Grenache","alvarinho":"Albariño","meunier":"Pinot Meunier","grenache/garnacha":"Grenache","monastrell":"Mourvèdre","monastrell / mourvèdre":"Mourvèdre","mourvedre":"Mourvèdre","shiraz":"Syrah","primitivo":"Zinfandel","pinot grigio":"Pinot Gris","spätburgunder":"Pinot Noir","viura":"Macabeo","sangiovese":"Sangiovese","moscato bianco":"Moscato"
} as Record<string,string>)[value.trim().toLowerCase()]||value;

export const aging=[
 {grape:"Cabernet Sauvignon",from:5,to:20,max:32},
 {grape:"Merlot",from:3,to:20,max:32},
 {grape:"Malbec",from:5,to:10,max:15},
 {grape:"Syrah",from:3,to:15,max:30},
 {grape:"Pinot Noir",from:3,to:15,max:30},
 {grape:"Grenache",from:3,to:15,max:25},
 {grape:"Monastrell / Mourvèdre",from:8,to:20,max:32},
 {grape:"Zinfandel",from:3,to:8,max:15},
 {grape:"Tempranillo",from:8,to:25,max:32},
 {grape:"Sangiovese",from:10,to:25,max:32}
];

export const bodyGroups=[
 {name:"Lett",desc:"Delikat og frisk",color:"#dc8a85",names:["Schiava","Gamay","Pinot Noir"]},
 {name:"Middels",desc:"Balansert og fruktig",color:"#b34458",names:["Grenache / Garnacha","Valpolicella","Bobal","Carménère","Carignan","Cabernet Franc","Mencía","Sangiovese","Negroamaro","Rhône / GSM","Barbera","Merlot","Montepulciano","Zinfandel","Tempranillo"]},
 {name:"Fyldig",desc:"Konsentrert og strukturert",color:"#60243e",names:["Nebbiolo","Nero d’Avola","Aglianico","Malbec","Bordeaux-blanding","Cabernet Sauvignon","Syrah","Pinotage","Petit Verdot","Mourvèdre","Touriga Nacional","Petite Sirah","Sagrantino","Tannat"]}
];

export type Style={id:string;type:string;name:string;desc:string;grapes:string[];notes:string[];examples:string[];body:string;sweet:string};
export const styles:Style[]=[
 {id:"red-light",type:"Rød",name:"Lett og saftig",desc:"Røde bær, frisk syre og lette tanniner. Ofte vin med lite fatpreg.",grapes:["Gamay","Pinot Noir","Schiava","Corvina"],notes:["Jordbær","Bringebær","Kirsebær","Tranebær","Fiol"],examples:["Beaujolais","Rød Bourgogne","Valpolicella"],body:"Lett",sweet:"Tørr"},
 {id:"red-fruit",type:"Rød",name:"Moden og fruktig",desc:"Rikere bærfrukt, ofte mykere tanniner og mer fylde. Moden frukt betyr ikke nødvendigvis restsukker.",grapes:["Grenache","Merlot","Zinfandel","Malbec","Montepulciano"],notes:["Jordbær","Plomme","Bjørnebær","Blåbær","Kanel","Sjokolade"],examples:["Côtes du Rhône","Mendoza Malbec","Primitivo"],body:"Middels–fyldig",sweet:"Vanligvis tørr"},
 {id:"red-earth",type:"Rød",name:"Jordlig og elegant",desc:"Jordlige, florale og urteaktige toner, ofte med god syre og kompleksitet.",grapes:["Pinot Noir","Nebbiolo","Sangiovese","Cabernet Franc"],notes:["Rose","Kirsebær","Skogbunn","Trøffel","Sopp","Urter","Tomatblad","Te"],examples:["Barbaresco","Barolo","Chianti Classico","Nuits-Saint-Georges"],body:"Middels–fyldig",sweet:"Tørr"},
 {id:"red-structure",type:"Rød",name:"Strukturert og krydret",desc:"Mørk frukt, tannin og gjerne krydder. Fat og modning kan gi sedertre, tobakk og lær.",grapes:["Cabernet Sauvignon","Syrah","Tempranillo","Mourvèdre","Petit Verdot","Tannat"],notes:["Solbær","Bjørnebær","Pepper","Tobakk","Sedertre","Lær","Lakris","Vanilje","Røyk","Paprika","Nellik"],examples:["Médoc","Rioja Reserva","Hermitage","Bordeaux-blanding"],body:"Fyldig",sweet:"Tørr"},
 {id:"red-amaro",type:"Rød",name:"Konsentrert og tørket frukt",desc:"Modne aromaer og rik kropp, ofte fra tørkede eller svært modne druer. Amarone er vanligvis tørr, mens Recioto er søt.",grapes:["Corvina","Zinfandel"],notes:["Rosin","Fiken","Plomme","Sjokolade","Kanel"],examples:["Amarone della Valpolicella","Recioto della Valpolicella"],body:"Fyldig",sweet:"Tørr til søt"},
 {id:"red-sweet",type:"Rød",name:"Søt og aromatisk",desc:"Duftende røde bær og blomster, ofte med lavere alkohol eller lett perlende stil.",grapes:["Brachetto","Corvina"],notes:["Jordbær","Bringebær","Rose","Kirsebær"],examples:["Brachetto d’Acqui","Søt Lambrusco","Recioto"],body:"Lett–fyldig",sweet:"Søt"},
 {id:"white-crisp",type:"Hvit",name:"Sitrus og mineralitet",desc:"Frisk syre, sitrus og eple; ofte lite eik og en slank, tørr stil.",grapes:["Chardonnay","Albariño","Aligoté","Pinot Gris","Assyrtiko","Melon de Bourgogne"],notes:["Sitron","Lime","Grapefrukt","Grønt eple","Kalk","Flint","Saltpreg"],examples:["Chablis","Muscadet","Rías Baixas","Pinot Grigio"],body:"Lett–middels",sweet:"Tørr"},
 {id:"white-green",type:"Hvit",name:"Grønn og urtepreget",desc:"Urteaktige og grønne aromaer, gjerne med høy syre og frisk finish.",grapes:["Sauvignon Blanc","Grüner Veltliner","Vermentino"],notes:["Stikkelsbær","Gress","Urter","Grapefrukt","Hvit pepper","Hylleblomst","Pasjonsfrukt"],examples:["Sancerre","Pouilly-Fumé","Vermentino","Grüner Veltliner"],body:"Lett–middels",sweet:"Tørr"},
 {id:"white-rich",type:"Hvit",name:"Kremet, fat og nøtter",desc:"Fyldigere tekstur. Malolaktisk omdanning, fat og lagring på bunnfall kan gi kremet struktur og smør-, vanilje- og nøttepreg.",grapes:["Chardonnay","Marsanne","Roussanne","Sémillon","Fiano"],notes:["Smør","Hasselnøtt","Vanilje","Mandel","Eik","Brioche","Honning","Karamell"],examples:["Chassagne-Montrachet","Meursault","Puligny-Montrachet","Hvit Rhône","Fatlagret Chardonnay"],body:"Middels–fyldig",sweet:"Vanligvis tørr"},
 {id:"white-aromatic",type:"Hvit",name:"Blomster og eksotisk frukt",desc:"Intense blomster- og frukttoner. Kan være tørr, halvtørr eller søt.",grapes:["Riesling","Viognier","Gewürztraminer","Moscato","Chenin Blanc"],notes:["Aprikos","Fersken","Litchi","Rose","Appelsinblomst","Mango","Petrol","Ananas"],examples:["Condrieu","Alsace Gewürztraminer","Riesling"],body:"Lett–fyldig",sweet:"Tørr til søt"},
 {id:"white-sweet",type:"Hvit",name:"Søt og honningpreget",desc:"Restsukker balanseres av syre. Sen høsting, botrytis eller tørking av druer kan gi konsentrert frukt.",grapes:["Riesling","Chenin Blanc","Sémillon","Moscato"],notes:["Honning","Aprikos","Kvede","Fersken","Appelsinskall","Mango"],examples:["Sauternes","Tokaji Aszú","Riesling Auslese","Vouvray Moelleux"],body:"Middels–fyldig",sweet:"Søt"},
 {id:"rose-fruit",type:"Rosé",name:"Frisk, fruktig rosé",desc:"Fra lys, tørr rosé til mer fruktige varianter. Røde bær og sitrus preger ofte stilen.",grapes:["Grenache","Pinot Noir","Sangiovese","Syrah"],notes:["Jordbær","Bringebær","Grapefrukt","Vannmelon","Rose"],examples:["Provence Rosé","Tavel","Rosado"],body:"Lett–middels",sweet:"Vanligvis tørr"},
 {id:"rose-savoury",type:"Rosé",name:"Urter og mer struktur",desc:"Tørr, matvennlig rosé med urter, røde bær og mer struktur.",grapes:["Mourvèdre","Cabernet Franc","Syrah"],notes:["Urter","Pepper","Kirsebær","Grapefrukt"],examples:["Bandol Rosé","Loire Rosé"],body:"Middels",sweet:"Tørr"},
 {id:"rose-off",type:"Rosé",name:"Fruktig med restsødme",desc:"Lette, fruktige roséviner som kan ha merkbar sødme.",grapes:["Zinfandel","Merlot","Grenache"],notes:["Jordbær","Vannmelon","Fersken"],examples:["Rosé d’Anjou","White Zinfandel"],body:"Lett",sweet:"Halvtørr til halvsøt"},
 {id:"bubbles-crisp",type:"Musserende",name:"Frisk og lett",desc:"Sitrus, eple og pære med friske bobler og lite utviklingspreg.",grapes:["Glera","Macabeo","Chardonnay"],notes:["Sitron","Pære","Eple","Blomster"],examples:["Cava Brut","Prosecco Brut","Champagne Extra Brut"],body:"Lett–middels",sweet:"Tørr"},
 {id:"bubbles-rich",type:"Musserende",name:"Brioche og kremet tekstur",desc:"Tradisjonell flaskegjæring og tid på bunnfall kan gi brød, brioche og nøtter.",grapes:["Chardonnay","Pinot Noir","Pinot Meunier"],notes:["Brioche","Toast","Mandel","Hasselnøtt","Sitron","Gjær"],examples:["Årgangs-Champagne","Blanc de Blancs","Franciacorta"],body:"Middels–fyldig",sweet:"Ofte tørr"},
 {id:"bubbles-rose",type:"Musserende",name:"Rosé med bobler",desc:"Friske røde bær, blomster og bobler, fra tørre til søte varianter.",grapes:["Pinot Noir","Grenache","Brachetto"],notes:["Jordbær","Bringebær","Rose","Appelsinskall"],examples:["Champagne Rosé","Crémant Rosé","Cava Rosado"],body:"Lett–middels",sweet:"Tørr til søt"},
 {id:"bubbles-sweet",type:"Musserende",name:"Søt og floral",desc:"Aromatisk, fruktig vin med tydelig restsødme, ofte lettere i kroppen.",grapes:["Moscato","Brachetto","Riesling"],notes:["Fersken","Drue","Rose","Appelsinblomst","Aprikos"],examples:["Moscato d’Asti","Brachetto d’Acqui","Demi-sec Champagne"],body:"Lett–middels",sweet:"Søt"},
 {id:"fort-red",type:"Dessert",name:"Rød sterkvin",desc:"Rik, mørk frukt og sødme. Fatlagring og flaskelagring kan gi forskjellige utviklingsaromaer.",grapes:["Touriga Nacional","Grenache"],notes:["Plomme","Fiken","Rosin","Sjokolade","Bjørnebær"],examples:["Vintage Port","Ruby Port","Banyuls","Maury"],body:"Fyldig",sweet:"Søt"},
 {id:"fort-oxid",type:"Dessert",name:"Oksidativ og nøttepreget",desc:"Bevisst oksidativ modning kan gi nøtter, tørket frukt og karamell. Ikke all Sherry er søt.",grapes:["Macabeo","Sémillon"],notes:["Mandel","Hasselnøtt","Valnøtt","Karamell","Fiken","Rosin","Toast"],examples:["Tawny Port","Madeira","Søt Oloroso / Cream Sherry","Vin Santo"],body:"Middels–fyldig",sweet:"Tørr til svært søt"},
 {id:"dessert-white",type:"Dessert",name:"Søt hvit dessertvin",desc:"Konsentrert frukt, honning og syre, ofte fra sent høstede eller botrytiserte druer.",grapes:["Riesling","Sémillon","Chenin Blanc","Moscato"],notes:["Honning","Aprikos","Appelsinskall","Kvede","Fersken"],examples:["Sauternes","Tokaji Aszú","Beerenauslese","Isvin"],body:"Middels–fyldig",sweet:"Søt–svært søt"},
];

export type AromaFamily={name:string;short:string[];color:string;kind:string;terms:string[];desc:string};
export const aromaFamilies:AromaFamily[]=[
 {name:"Rød frukt",short:["RØD","FRUKT"],color:"#b94c58",kind:"Drue og gjæring",terms:["Jordbær","Bringebær","Kirsebær","Tranebær"],desc:"Friske, saftige bærtoner, særlig forbundet med mange lysere rødviner og rosé."},
 {name:"Mørk frukt",short:["MØRK","FRUKT"],color:"#613754",kind:"Drue og gjæring",terms:["Solbær","Bjørnebær","Blåbær","Plomme"],desc:"Mørke bær og moden steinfrukt, typisk i mange mer konsentrerte røde viner."},
 {name:"Sitrus",short:["SITRUS"],color:"#d0ad4e",kind:"Drue og gjæring",terms:["Sitron","Lime","Grapefrukt","Appelsinskall"],desc:"Friske sitrusaromaer som ofte ledsager høy syre, særlig i hvitvin."},
 {name:"Lys frukt",short:["LYS","FRUKT"],color:"#91a767",kind:"Drue og gjæring",terms:["Eple","Pære","Fersken","Aprikos","Kvede"],desc:"Eple- og steinfruktnoter fra slanke, friske viner til fyldigere hvitviner."},
 {name:"Tropisk frukt",short:["TROPISK"],color:"#dc8845",kind:"Drue og gjæring",terms:["Ananas","Mango","Litchi","Pasjonsfrukt","Vannmelon"],desc:"Moden og eksotisk frukt, ofte forbundet med aromatiske druer eller varmere klima."},
 {name:"Blomster",short:["BLOMSTER"],color:"#c578a3",kind:"Drue og gjæring",terms:["Rose","Fiol","Hylleblomst","Appelsinblomst","Blomster"],desc:"Fra delikat fiol til intens rose og appelsinblomst. Typisk for flere aromatiske druer."},
 {name:"Grønt og urter",short:["GRØNT","URTER"],color:"#52836a",kind:"Drue og gjæring",terms:["Paprika","Gress","Urter","Stikkelsbær","Tomatblad"],desc:"Grønne og vegetale assosiasjoner, fra friske urter til karakteristisk paprika."},
 {name:"Krydder",short:["KRYDDER"],color:"#a96a3b",kind:"Drue, gjæring og fat",terms:["Pepper","Hvit pepper","Lakris","Kanel","Nellik"],desc:"Pepper kan stamme fra druen; lakris, kanel og andre kryddertoner kan også påvirkes av vinmaking og fat."},
 {name:"Fat og krem",short:["FAT","KREM"],color:"#a6835b",kind:"Vinmaking",terms:["Smør","Vanilje","Sedertre","Eik","Sjokolade","Røyk"],desc:"Fat, malolaktisk omdanning og andre produksjonsvalg kan gi ristede, kremete og krydrede aromaer."},
 {name:"Modning og jord",short:["MODNING","JORD"],color:"#705b4e",kind:"Modning",terms:["Lær","Tobakk","Skogbunn","Trøffel","Sopp","Rosin","Fiken","Te","Tjære"],desc:"Aromaer som kan utvikles med tid i flaske, bevisst modning eller tørking av druer."},
 {name:"Gjær og nøtter",short:["GJÆR","NØTTER"],color:"#ba9465",kind:"Vinmaking og modning",terms:["Brioche","Toast","Gjær","Mandel","Hasselnøtt","Valnøtt","Honning","Karamell"],desc:"Bunnfallslagring, fat, botrytis og oksidativ modning kan gi forskjellige brød-, nøtte- og honningtoner."},
 {name:"Mineralske toner",short:["MINERAL"],color:"#728994",kind:"Sensoriske assosiasjoner",terms:["Kalk","Flint","Skifer","Saltpreg","Petrol"],desc:"Beskrivende assosiasjoner til stein, salt eller røykaktige og utviklede toner; de betyr ikke at mineraler fra jord nødvendigvis er direkte smakt i vinen."},
];
export const aromaAliases:Record<string,string[]>={
 "Rød frukt":["Røde bær","Rød frukt"],"Mørk frukt":["Mørke bær","Mørk frukt"],"Sitrus":["Sitrus"],"Lys frukt":["Steinfrukt"],"Blomster":["Floral","Blomster"],
 "Grønt og urter":["Grønne toner"],"Krydder":["Krydder"],"Fat og krem":["Fat","Fatpreg"],"Modning og jord":["Jord","Jordlig","Utvikling"],"Gjær og nøtter":["Nøtter","Mandeltone"],"Mineralske toner":["Mineraler","Mineralitet","Mineralsk"],
 "Eple":["Grønt eple"],"Kirsebær":["Svart kirsebær"],"Pepper":["Hvit pepper","Svart pepper"],"Mandel":["Mandeltone"],"Eik":["Fat","Eikefat"],"Saltpreg":["Salt"],"Skogbunn":["Jord","Jordlig"],"Sopp":["Trøffel"],
};
const clean=(s:string)=>s.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
export function sameAroma(a:string,b:string){const x=clean(a),y=clean(b);return x===y||(aromaAliases[b]||[]).some(v=>clean(v)===x)||(aromaAliases[a]||[]).some(v=>clean(v)===y)}
export function aromaMatch(notes:string[],family:AromaFamily,term?:string|null){
 return notes.some(n=>term?sameAroma(n,term):[family.name,...family.terms].some(t=>sameAroma(n,t)));
}

export const sweetness=[
 {label:"Knusktørr",description:"Lite merkbar sødme, stram struktur",color:"#384b4c",red:["Tannat","Nebbiolo","Sagrantino","Chianti","Bordeaux"],white:["Chablis","Muscadet","Sancerre"],rose:["Provence Rosé"],spark:["Brut Nature / Extra Brut"],dessert:[]},
 {label:"Tørr",description:"Frukt og krydder uten tydelig restsødme",color:"#956056",red:["Pinot Noir","Tempranillo","Syrah","Merlot","Malbec","Garnacha","Amarone"],white:["Meursault","Pinot Grigio","Tørr Riesling","Vermentino"],rose:["Tavel","Bandol Rosé","Rosado"],spark:["Champagne Brut","Cava Brut","Prosecco Brut"],dessert:["Fino Sherry"]},
 {label:"Halvtørr / halvsøt",description:"Merkbar sødme balansert av syre",color:"#bb7568",red:["Lambrusco Amabile","Brachetto (varierer)"],white:["Riesling Kabinett (kan være tørr)","Vouvray demi-sec"],rose:["Rosé d’Anjou","White Zinfandel"],spark:["Prosecco Extra Dry","Champagne Sec"],dessert:["Medium Sherry"]},
 {label:"Søt",description:"Tydelig restsødme, rik frukt",color:"#a5435a",red:["Brachetto d’Acqui","Recioto","Søt Lambrusco"],white:["Riesling Auslese","Vouvray Moelleux"],rose:["Søt rosé"],spark:["Moscato d’Asti","Champagne Demi-sec"],dessert:["Ruby Port","Banyuls","Maury","Sauternes"]},
 {label:"Svært søt",description:"Konsentrert, sirupsaktig uttrykk",color:"#682742",red:["Svært søt Recioto (varierer)"],white:["Beerenauslese","Trockenbeerenauslese","Isvin"],rose:[],spark:["Doux Champagne"],dessert:["Pedro Ximénez","Vin Santo (søt stil)","Søt Tawny Port","Tokaji Aszú"]},
];
