import { pageHead } from "@/lib/page-head";
import { CatalogDownload } from "@/components/CatalogDownload";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Search, PackageSearch, X, UserRound, ShoppingCart, MessageCircle, Grid2X2, Disc3, Cog, Zap, Filter, Gauge, CarFront, BatteryCharging, CircleDot, Settings2, ClipboardList, GitCompareArrows, History } from "lucide-react";
import { accessQuery } from "@/lib/access";
import { supabase } from "@/integrations/supabase/client";
import { productsQuery, categoriesQuery, productMatches, type Product } from "@/lib/queries";
import { brl } from "@/lib/brand";
import { draftActions, useDraft } from "@/lib/order-store";
import { toast } from "sonner";
import { partImage } from "@/lib/part-images";
import hdCatalog from "@/data/hd-catalog.json";
import { readOffers } from "@/routes/ofertas";

export const Route = createFileRoute("/_authenticated/catalogo")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { marca?: "FCO" | "HD" | undefined; modo?: "consulta" | "venda" | undefined; q?: string | undefined } => ({
    marca: search["marca"] === "FCO" || search["marca"] === "HD" ? search["marca"] : undefined,
    modo: search["modo"] === "consulta" || search["modo"] === "venda" ? search["modo"] : undefined,
    q: typeof search["q"] === "string" ? search["q"].slice(0, 100) : undefined,
  }),
  head: () => pageHead("/catalogo", "Catálogo de Peças FCO e HD | Netinho Auto Parts", "Consulte códigos, aplicações e referências das peças FCO e HD no catálogo da Netinho Auto Parts."),
  component: Catalog,
});

type CatalogProduct = Product & { localOnly?: boolean };

// Identificação documental da marca, não homologação de aplicação.
// Exibir somente referências que continuam cadastradas na própria peça FCO.
// Origem: revisão fco_cross_references (2026-12-17).
type IdentifiedReference = { brand: "LuK" | "Sachs"; code: string };
const referenceBrandLogos: Record<IdentifiedReference["brand"], string> = {
  // Logos documentadas nos arquivos de marca de Schaeffler e ZF, via Wikimedia Commons.
  LuK: "https://upload.wikimedia.org/wikipedia/commons/9/9f/LuK_logo.svg",
  Sachs: "https://upload.wikimedia.org/wikipedia/commons/8/83/ZF_Sachs_logo.svg",
};
function ReferenceBrandLogo({ brand }: { brand: IdentifiedReference["brand"] }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className={brand === "LuK" ? "rounded bg-[#ffda00] px-2 py-0.5 font-black text-black" : "rounded bg-[#102a52] px-2 py-0.5 font-black text-white"}>{brand}</span>;
  return <img src={referenceBrandLogos[brand]} alt={brand} referrerPolicy="no-referrer" loading="lazy" decoding="async" onError={() => setFailed(true)} className="h-7 w-[64px] max-w-full object-contain" />;
}

const identifiedReferences: Record<string, IdentifiedReference[]> = {
  "FCKE002": [
    {
      "brand": "LuK",
      "code": "621 3066 33"
    }
  ],
  "FCKE007": [
    {
      "brand": "LuK",
      "code": "620310033"
    }
  ],
  "FCKE008": [
    {
      "brand": "LuK",
      "code": "622 3150 33"
    }
  ],
  "FCKE011": [
    {
      "brand": "Sachs",
      "code": "3000 000 782"
    },
    {
      "brand": "LuK",
      "code": "620 312700"
    }
  ],
  "FCKE012": [
    {
      "brand": "LuK",
      "code": "618216800"
    }
  ],
  "FCKE013": [
    {
      "brand": "LuK",
      "code": "621 3003 00"
    }
  ],
  "FCKE015": [
    {
      "brand": "LuK",
      "code": "620 3106 00"
    }
  ],
  "FCKE026": [
    {
      "brand": "Sachs",
      "code": "3000 000 782"
    }
  ],
  "FCKE035": [
    {
      "brand": "LuK",
      "code": "619 3047 00"
    }
  ],
  "FCKE048": [
    {
      "brand": "LuK",
      "code": "620308600"
    }
  ],
  "FCKE068": [
    {
      "brand": "LuK",
      "code": "624 3445 00"
    }
  ],
  "FCKE081": [
    {
      "brand": "LuK",
      "code": "620 3028 00"
    }
  ]
};
const compactRef = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "");
const referenceTokens = (product: CatalogProduct) => (product.refs ?? "").split(/[\/;,|·\n]+/).map(ref => ref.trim());
function getIdentifiedReferences(product: CatalogProduct): IdentifiedReference[] {
  if ((product.manufacturer ?? "FCO").trim().toUpperCase() !== "FCO") return [];
  const known = identifiedReferences[compactRef(product.code)] ?? [];
  const tokens = new Set(referenceTokens(product).map(ref => compactRef(ref)));
  return known.filter(ref => tokens.has(compactRef(ref.code)));
}
function brandReferenceTerm(query: string) {
  const match = query.trim().match(/^(luk|sachs)(?=$|[\s:.-]|\d)[\s:.-]*(.*)$/i);
  return match ? { brand: match[1].toLowerCase(), code: compactRef(match[2]) } : null;
}
function catalogProductMatches(product: CatalogProduct, query: string) {
  const brandTerm = brandReferenceTerm(query);
  if (!brandTerm) return productMatches(product, query);
  return getIdentifiedReferences(product).some(ref =>
    ref.brand.toLowerCase() === brandTerm.brand && compactRef(ref.code).includes(brandTerm.code));
}
function exactCatalogReference(product: CatalogProduct, query: string) {
  const brandTerm = brandReferenceTerm(query);
  if (brandTerm) return !!brandTerm.code && getIdentifiedReferences(product).some(ref =>
    ref.brand.toLowerCase() === brandTerm.brand && compactRef(ref.code) === brandTerm.code);
  const key = compactRef(query);
  return key.length >= 3 && /\d/.test(key) && referenceTokens(product).some(ref => compactRef(ref) === key);
}

type VehicleBrand = { name: string; pattern: RegExp; slug: string; color: string };
const vehicleBrands: VehicleBrand[] = [
  { name: "Audi", pattern: /\baudi\b/i, slug: "audi", color: "000000" },
  { name: "Volkswagen", pattern: /\bvolkswagen\b|\bvw\b|\bgol\b|\bfox\b|\bpolo\b|\bvoyage\b|\bsaveiro\b/i, slug: "volkswagen", color: "001E50" },
  { name: "Fiat", pattern: /\bfiat\b|\bpalio\b|\buno\b|\bstrada\b|\bargo\b|\bmobi\b/i, slug: "fiat", color: "941711" },
  { name: "Chevrolet", pattern: /\bchevrolet\b|\bchevy\b|\b(onix|ônix|corsa|celta|prisma|spin|s10|classic|cruze|tracker|montana|astra|agile|blazer|camaro|captiva|cobalt|equinox|meriva|omega|sonic|vectra|zafira)\b/i, slug: "chevrolet", color: "D1A24A" },
  { name: "Ford", pattern: /\bford\b|\b(ka|fiesta|ecosport|focus|ranger|fusion|bronco|edge|escort|mustang|territory|maverick|f-150|courier)\b/i, slug: "ford", color: "002E6B" },
  { name: "Renault", pattern: /\brenault\b|\b(sandero|logan|duster|kwid)\b/i, slug: "renault", color: "FFCC33" },
  { name: "Toyota", pattern: /\btoyota\b|\b(corolla|hilux|etios|yaris)\b/i, slug: "toyota", color: "EB0A1E" },
  { name: "Honda", pattern: /\bhonda\b|\b(civic|fit|hr-v|city)\b/i, slug: "honda", color: "CC0000" },
  { name: "Hyundai", pattern: /\bhyundai\b|\b(hb20|creta|tucson)\b/i, slug: "hyundai", color: "002C5F" },
  { name: "Nissan", pattern: /\bnissan\b|\b(kicks|versa|sentra|march)\b/i, slug: "nissan", color: "C3002F" },
  { name: "Peugeot", pattern: /\bpeugeot\b/i, slug: "peugeot", color: "000000" },
  { name: "Citroën", pattern: /\bcitro[eë]n\b/i, slug: "citroen", color: "AC1926" },
  { name: "Jeep", pattern: /\bjeep\b|\b(renegade|compass)\b/i, slug: "jeep", color: "000000" },
  { name: "Mitsubishi", pattern: /\bmitsubishi\b|\b(l200|pajero|outlander|asx)\b/i, slug: "mitsubishi", color: "E60012" },
  { name: "BMW", pattern: /\bbmw\b/i, slug: "bmw", color: "0066B1" },
  { name: "Mercedes-Benz", pattern: /\bmercedes(?:-benz)?\b|\bsprinter\b/i, slug: "mercedes", color: "FFFFFF" },
  { name: "Kia", pattern: /\bkia\b|\b(sportage|cerato|sorento|picanto)\b/i, slug: "kia", color: "BB162B" },
  { name: "Land Rover", pattern: /\bland\s?rover\b|\b(discovery|defender|evoque)\b/i, slug: "landrover", color: "005A2B" },
  { name: "Volvo", pattern: /\bvolvo\b|\b(xc40|xc60|xc90)\b/i, slug: "volvo", color: "003057" },
];
// Modelos exibidos apenas quando citados explicitamente na aplicação da peça.
const vehicleModels: Record<string, string[]> = {
  Volkswagen: ["Gol", "Voyage", "Polo", "Fox", "Saveiro", "Golf", "Jetta", "Virtus", "T-Cross", "Nivus", "Up", "Amarok", "Fusca", "Kombi", "Parati", "Passat", "Polo GTS", "Quantum", "Taos", "Tera", "Tiguan", "Touareg", "Santana"],
  Fiat: ["Uno", "Palio", "Siena", "Strada", "Argo", "Mobi", "Toro", "Cronos", "Punto", "Doblò", "Fiorino", "Idea", "Bravo", "Linea", "500", "Fastback", "Pulse", "Ducato", "Grand Siena", "Palio Weekend", "Uno Novo", "Brava", "Marea"],
  Chevrolet: ["Onix", "Prisma", "Corsa", "Celta", "Classic", "Cruze", "S10", "Spin", "Tracker", "Montana", "Astra", "Agile", "Blazer", "Camaro", "Captiva", "Cobalt", "Equinox", "Meriva", "Omega", "Sonic", "Vectra", "Zafira", "Trailblazer", "Silverado", "Malibu", "Corsa SW", "Corsa Pickup", "Onix Plus"],
  Ford: ["Ka", "Fiesta", "Focus", "EcoSport", "Ranger", "Fusion", "Bronco", "Edge", "Escort", "Mustang", "Territory", "Maverick", "F-150", "Courier", "Transit", "Pampa", "Corcel", "Belina", "Explorer", "F-250"],
  Renault: ["Kwid", "Sandero", "Logan", "Duster", "Oroch", "Clio", "Kangoo", "Captur", "Kardian", "Fluence", "Megane", "Scenic", "Trafic"],
  Hyundai: ["HB20", "Creta", "Tucson", "i30", "Azera", "Elantra", "Santa Fé", "HB20S", "ix35"],
  Toyota: ["Corolla", "Etios", "Hilux", "Yaris", "Corolla Cross", "SW4", "RAV4", "Prado"],
  Honda: ["Civic", "Fit", "City", "HR-V", "Accord", "CR-V", "WR-V", "BR-V", "ZR-V"],
  Nissan: ["Kicks", "Versa", "Sentra", "March", "Frontier", "Altima", "Pathfinder", "X-Trail"],
  Peugeot: ["206", "207", "208", "307", "308", "2008", "3008", "Partner", "408"],
  "Citroën": ["C3", "C4", "Aircross", "Berlingo"],
  Jeep: ["Renegade", "Compass", "Commander", "Wrangler", "Gladiator"],
  Mitsubishi: ["L200", "Pajero", "Outlander", "ASX", "Eclipse Cross"],
  BMW: ["Série 1", "Série 3", "X1", "X3", "X5"],
  "Mercedes-Benz": ["Classe A", "Classe C", "Sprinter", "GLA", "GLC"],
  Kia: ["Picanto", "Cerato", "Sportage", "Sorento", "Rio"],
  "Land Rover": ["Discovery", "Defender", "Evoque"],
  Volvo: ["XC40", "XC60", "XC90"],
};
const mentionsModel = (application: string, model: string) =>
  new RegExp(`(^|[^\\p{L}\\p{N}])${model}(?=$|[^\\p{L}\\p{N}])`, "iu").test(application);
/** Fotografias identificadas por modelo, com origem no Wikimedia Commons. */
const vehicleImageFiles: Record<string, Record<string,string>> = {"chevrolet":{"catalogochevroletembranco":"Catálogo Chevrolet em Branco.webp","colagemdeveiculoschevroletbrancos":"Colagem de Veículos Chevrolet Brancos.webp","agile":"agile.webp","astra":"astra.webp","blazer":"blazer.webp","camaro":"camaro.webp","capitiva":"capitiva.webp","captiva":"captiva.webp","celta":"celta.webp","classic":"classic.webp","cobalt":"cobalt.webp","corsaclassic":"corsa classic.webp","corsajoy":"corsa joy.webp","corsapickup":"corsa pickup.webp","corsasw":"corsa sw.webp","corsa":"corsa.webp","cruze":"cruze.webp","equinox":"equinox.webp","malibu":"malibu.webp","meriva":"meriva.webp","montana":"montana.webp","omega":"omega.webp","onixplus":"onix plus.webp","onix":"onix.webp","prisma":"prisma.webp","s10":"s10.webp","silverado":"silverado.webp","sonic":"sonic.webp","spin":"spin.webp","tracker":"tracker.webp","trailblazer":"trailblazer.webp","vectra":"vectra.webp","zafira":"zafira.webp"},"citroen":{"aircross":"aircross.webp","berlingo":"berlingo.webp","c3":"c3.webp","c4cactus":"c4 cactus.webp","c4":"c4.webp"},"fiat":{"500":"500.webp","argo":"argo.webp","brava":"brava.webp","bravo":"bravo.webp","cronos":"cronos.webp","doblo":"doblo.webp","ducato":"ducato.webp","fastback":"fastback.webp","fiat":"fiat.webp","fiorinonova":"fiorino nova.webp","fiorino":"fiorino.webp","grandsiena":"grand siena.webp","idea":"idea.webp","journey":"journey.webp","linea":"linea.webp","marea":"marea.webp","mobi":"mobi.webp","palionovo":"palio novo.webp","palioweekendadventure":"palio weekend adventure.webp","palioweekend":"palio weekend.webp","palio":"palio.webp","pickupfiorino":"pickup fiorino.webp","pulse":"pulse.webp","punto":"punto.webp","siena":"siena.webp","strada":"strada.webp","tempra":"tempra.webp","toro":"toro.webp","unonovo":"uno novo.webp","uno":"uno.webp"},"ford":{"belina":"belina.webp","bronco":"bronco.webp","corcel":"corcel.webp","courier":"courier.webp","courrier":"courrier.webp","delrei":"delrei.webp","ecosport":"ecosport.webp","edge":"edge.webp","escort":"escort.webp","explorer":"explorer.webp","f150":"f150.webp","f250":"f250.webp","f350":"f350.webp","f4000":"f4000.webp","fiesta":"fiesta.webp","focus":"focus.webp","fusion":"fusion.webp","ka":"ka.webp","maverick":"maverick.webp","pampa":"pampa.webp","ranger":"ranger.webp","transit":"transit.webp"},"honda":{"accord":"accord.webp","brv":"brv.webp","city":"city.webp","civic":"civic.webp","crv":"crv.webp","fit":"fit.webp","hrv":"hrv.webp","ridgeline":"ridgeline.webp","wrv":"wrv.webp","zrv":"zrv.webp"},"hyundai":{"azera":"azera.webp","creta":"creta.webp","elantra":"elantra.webp","hb20":"hb20.webp","hb20s":"hb20s.webp","i30":"i30.webp","ix35":"ix35.webp","santafe":"santa-fé.webp","tucson":"tucson.webp"},"jeep":{"commander":"commander.webp","compass":"compass.webp","gladiator":"gladiator.webp","renegade":"renegade.webp","wrangler":"wrangler.webp"},"kia":{"cerato":"cerato.webp","picanto":"picanto.webp","rio":"rio.webp","sorento":"sorento.webp","sportage":"sportage.webp"},"mercedes":{"sprinter":"Sprinter.webp","asx":"asx.webp","eclipsecross":"eclipse cross.webp","l200":"l200.webp","outlander":"outlander.webp","pajero":"pajero.webp"},"mitsubishi":{"asx":"asx.webp","eclipsecross":"eclipse cross.webp","l200":"l200.webp","outlander":"outlander.webp","pajero":"pajero.webp"},"nissan":{"altima":"altima.webp","frontier":"frontier.webp","kicks":"kicks.webp","march":"march.webp","pathfinder":"pathfinder.webp","sentra":"sentra.webp","versa":"versa.webp","xtrail":"x-trail.webp"},"peugeot":{"206":"206.webp","207":"207.webp","208":"208.webp","307":"307.webp","308":"308.webp","408":"408.webp","2008":"2008.webp","3008":"3008.webp","partner":"partner.webp"},"renault":{"captur":"captur.webp","cliosedan":"clio sedan.webp","clio":"clio.webp","duster":"duster.webp","fluence":"fluence.webp","kangoo":"kangoo.webp","kardian":"kardian.webp","kwid":"kwid.webp","logan":"logan.webp","master":"master.webp","megane":"megane.webp","oroch":"oroch.webp","sanderostepway":"sandero stepway.webp","sandero":"sandero.webp","scenic":"scenic.webp","trafic":"trafic.webp","vanmaster":"van master.webp"},"toyota":{"corollacross":"corolla cross.webp","corolla":"corolla.webp","etios":"etios.webp","hillux":"hillux.webp","hilux":"hilux.webp","prado":"prado.webp","rav4":"rav4.webp","sw4":"sw4.webp","yaris":"yaris.webp"},"volkswagen":{"up":"UP.webp","amarok":"amarok.webp","fox":"fox.webp","fusca":"fusca.webp","gol":"gol.webp","golf":"golf.webp","jetta":"jetta.webp","kombi":"kombi.webp","nivus":"nivus.webp","parati":"parati.webp","passat":"passat.webp","pologts":"polo-gts.webp","polo":"polo.webp","quantum":"quantum.webp","santana":"santana.webp","saveiro":"saveiro.webp","taos":"taos.webp","tcross":"tcross.webp","tera":"tera.webp","tiguan":"tiguan.webp","touareg":"touareg.webp","virtus":"virtus.webp","voyage":"voyage.webp"}};
const modelFilename = (name: string) => name.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
function VehicleModelPicture({name,brand}:{name:string;brand:string}) {
  const slug = vehicleBrands.find(item => item.name === brand)?.slug;
  const filename = slug ? vehicleImageFiles[slug]?.[modelFilename(name)] : undefined;
  const photo = slug && filename ? `/images/veiculos/${slug}/${encodeURIComponent(filename)}` : null;
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[photo]);
  return photo&&!failed ? <img src={photo} alt={`Modelo ${name}`} loading="lazy" decoding="async" onError={()=>setFailed(true)} className="h-12 w-full object-contain transition-transform duration-200 group-hover:scale-105" /> : <div className="h-12 w-full"><VehicleModelIllustration name={name}/></div>;
}

/** Miniaturas vetoriais locais, com silhuetas e cores próprias por modelo. */
function VehicleModelIllustration({ name }: { name: string }) {
  const pickup = /saveiro|strada|montana|oroch|toro|s10|hilux|ranger|amarok|frontier/i.test(name);
  const suv = /tracker|creta|tucson|duster|renegade|compass|commander|ecosport|kicks|hr-v|t-cross|nivus|2008|3008/i.test(name);
  const sedan = /voyage|virtus|prisma|classic|cruze|corolla|civic|city|versa|sentra|logan|siena|cronos|fusion|jetta|astra/i.test(name);
  const compact = /celta|corsa|gol|uno|mobi|kwid|ka|up|fox|palio|polo/i.test(name);
  const palette: Record<string, string> = { Gol:"#c2c7cc", Saveiro:"#e3e6e9", Voyage:"#838e98", Amarok:"#c4cbd1", Polo:"#f0f1f3", Astra:"#9da9b8", Celta:"#e2e7ec", Corsa:"#aebac7", Onix:"#d3d8dd", Uno:"#cfdee8", Palio:"#b9c6cf", Strada:"#d6dce2", Corolla:"#d7dce0", HB20:"#cbd4dc", Fiesta:"#bdc8d3" };
  const paint = palette[name] ?? ["#c4cbd2","#d7dce1","#a8b6c5","#e0e4e8"][Array.from(name).reduce((sum,c)=>sum+c.charCodeAt(0),0)%4];
  const cab = pickup ? "M47 47 L64 26 Q67 23 74 23 L104 23 Q109 24 112 29 L121 47" : suv ? "M35 47 L53 24 Q56 20 64 20 L119 20 Q126 21 133 28 L145 47" : sedan ? "M36 47 L58 29 Q63 25 70 25 L111 25 Q120 25 129 33 L142 47" : "M39 47 L59 26 Q63 22 71 22 L112 22 Q118 23 125 31 L138 47";
  const glazing = pickup ? "M51 44 L67 29 L102 29 L114 44 Z" : suv ? "M44 44 L59 26 L119 26 L135 44 Z" : sedan ? "M46 44 L62 31 L113 31 L132 44 Z" : "M48 44 L64 28 L110 28 L128 44 Z";
  const tail = pickup ? "M121 47 L182 47 L185 64" : suv ? "M145 47 L178 53 L183 64" : sedan ? "M142 47 L178 53 L183 64" : "M138 47 L175 52 L183 64";
  const rearWheel = pickup ? 157 : suv ? 157 : sedan ? 157 : compact ? 151 : 156;
  const uid = name.toLowerCase().replace(/[^a-z0-9]/g,"");
  return <svg viewBox="0 0 210 92" role="img" aria-label={`Miniatura ilustrada de ${name}`} className="h-full w-full transition-transform duration-200 group-hover:scale-105">
    <defs>
      <linearGradient id={`paint-${uid}`} x1="0" y1="0" x2=".3" y2="1"><stop offset="0%" stopColor="#fff"/><stop offset="48%" stopColor={paint}/><stop offset="100%" stopColor="#778492"/></linearGradient>
      <linearGradient id={`glass-${uid}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#213c56"/><stop offset="100%" stopColor="#9cb3c7"/></linearGradient>
    </defs>
    <ellipse cx="105" cy="77" rx="90" ry="7" fill="#566d85" opacity=".17"/>
    <path d={`M19 64 L27 52 L39 47 ${cab} ${tail} L187 69 L184 74 L23 74 L18 70 Z`} fill={`url(#paint-${uid})`} stroke="#526171" strokeWidth="1.8"/>
    <path d={glazing} fill={`url(#glass-${uid})`} stroke="#617689" strokeWidth="1.3"/>
    <path d={pickup ? "M88 29 L88 44 M119 48 L119 65" : "M88 28 L88 44 M128 48 L128 65"} stroke="#65788b" strokeWidth="1.6"/>
    <path d="M28 59 L41 57" stroke="#fff3c6" strokeWidth="3.5" strokeLinecap="round"/>
    <path d="M174 59 L184 62" stroke="#b94444" strokeWidth="3" strokeLinecap="round"/>
    <path d="M27 68 L182 68" stroke="#8995a3" strokeWidth="1.3"/>
    <path d="M96 52 L112 52 M100 54 L107 54" stroke="#5c6d7e" strokeWidth="1.2" strokeLinecap="round"/>
    <circle cx="58" cy="72" r="13" fill="#202a35" stroke="#536170" strokeWidth="1"/><circle cx="58" cy="72" r="7.5" fill="#e6ebf0" stroke="#8190a0" strokeWidth="2"/><circle cx="58" cy="72" r="2.5" fill="#8e9eaf"/>
    <circle cx={rearWheel} cy="72" r="13" fill="#202a35" stroke="#536170" strokeWidth="1"/><circle cx={rearWheel} cy="72" r="7.5" fill="#e6ebf0" stroke="#8190a0" strokeWidth="2"/><circle cx={rearWheel} cy="72" r="2.5" fill="#8e9eaf"/>
  </svg>;
}

const catalogBrandLogoFiles: Record<string, string> = {
  audi: "audi.webp",
  volkswagen: "volkswagen-3d.webp",
  fiat: "fiat-3d.webp",
  chevrolet: "chevrolet-3d.webp",
  ford: "ford-3d.webp",
  renault: "renault.webp",
  toyota: "toyota.webp",
  honda: "honda.webp",
  hyundai: "hyundai.webp",
  nissan: "nissan.webp",
  peugeot: "peugeot.webp",
  citroen: "citroen.webp",
  jeep: "jeep.webp",
  mitsubishi: "mitsubishi.webp",
  bmw: "bmw.webp",
  mercedes: "mercedes-benz.webp",
  kia: "kia.webp",
  volvo: "volvo.webp",
};

function VehicleBrandIcons({ application }: { application?: string | null }) {
  if (!application) return null;
  const matches = vehicleBrands.filter((brand) => brand.pattern.test(application));
  if (!matches.length) return null;
  return <div className="my-1 flex flex-wrap items-center justify-center gap-2" aria-label="Montadoras identificadas nas aplicações">
    {matches.map((brand) => {
      const localFile = catalogBrandLogoFiles[brand.slug];
      return <span key={brand.name} title={brand.name} className="inline-flex items-center justify-center rounded-lg bg-transparent p-0.5" aria-label={brand.name}>
        <img src={localFile ? `/images/logos-montadoras/${localFile}` : `https://cdn.simpleicons.org/${brand.slug}/${brand.color}`} alt={`Logo ${brand.name}`} loading="lazy" decoding="async" className="h-10 w-12 object-contain sm:h-12 sm:w-14" />
      </span>;
    })}
  </div>;
}

const localHd = hdCatalog.map((p) => ({
  id: p.id, code: p.code, application: p.application,
  refs: [p.name, p.refs].filter(Boolean).join(" · "),
  categories: { name: `HD · ${p.category}` }, category_id: "hd",
  manufacturer: "HD", image_url: p.image, catalog_page: p.catalogPage,
  price_cash: null, price_30: null, price_30_45_60: null,
  price_30_45_60_75: null, price_note: null, search_text: null,
  stock: 0, active: true, brand: "HD", created_at: "", updated_at: "", localOnly: true,
})) as CatalogProduct[];

const categoryPhotos: Array<[RegExp, string]> = [
  [/atuador\s*(?:de\s*)?(?:embreagem|hidr[aá]ulic)|atuador.*hidr[aá]ulic/i, "Atuador de Embreagem.webp"],
  [/bobina.*igni/i, "Bobina de Ignição.webp"],
  [/bomba.*dire/i, "Bomba de direção.webp"],
  [/caixa.*dire|dire[cç][aã]o/i, "Caixa de Direção.webp"],
  [/coxim.*amortec/i, "Coxim de Amortecedor.webp"],
  [/corrente.*comando/i, "Kit de corrente de comando.webp"],
  [/kit.*embreagem|embreagem.*kit/i, "Kit de embreagem.webp"],
  [/revestimento/i, "Revestimento.webp"],
  [/rolamento.*embreagem/i, "Rolamento de Embreagem.webp"],
  [/rolamento.*roda/i, "Rolamento de Roda.webp"],
  [/\btbi\b|corpo.*borboleta/i, "TBI.webp"],
  [/turbina|turbo/i, "Turbina.webp"],
];
const displayCategoryName = (name: string) => /^atuador hidr[aá]ulico$/i.test(name.trim()) ? "Atuador e Embreagem" : name;
const categoryPhoto = (name: string) => {
  const filename = categoryPhotos.find(([pattern]) => pattern.test(name))?.[1];
  return filename ? `/images/categorias/${encodeURIComponent(filename)}` : null;
};

function Catalog() {
  const search = Route.useSearch();
  const [q, setQ] = useState(search.q ?? "");
  const [searchInput, setSearchInput] = useState(search.q ?? "");
  const [manufacturer, setManufacturer] = useState("FCO");
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("all");
  const [vehicleBrand, setVehicleBrand] = useState("all");
  const [vehicleModel, setVehicleModel] = useState("all");
  const [hasSelectedCategory, setHasSelectedCategory] = useState(false);
  const dq = q; // Filtra a cada tecla, sem aguardar confirmação.
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem("netinho-catalog-recent-searches") || "[]");
      return Array.isArray(stored) ? stored.filter((item): item is string => typeof item === "string").slice(0, 4) : [];
    } catch { return []; }
  });
  const rememberSearch = (term: string) => {
    const cleaned = term.trim();
    if (!cleaned) return;
    setRecentSearches((previous) => {
      const next = [cleaned, ...previous.filter((item) => item.toLocaleLowerCase("pt-BR") !== cleaned.toLocaleLowerCase("pt-BR"))].slice(0, 4);
      try { localStorage.setItem("netinho-catalog-recent-searches", JSON.stringify(next)); } catch { /* storage unavailable */ }
      return next;
    });
  };
  const chooseRecentSearch = (term: string) => {
    setSearchInput(term);
    setQ(term);
    setPage(1);
    rememberSearch(term);
    setSearchFocused(false);
  };
  const [compared, setCompared] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [recentCodes, setRecentCodes] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("netinho-recent-products") || "[]") as string[]; }
    catch { return []; }
  });
  const recordViewed = (code: string) => setRecentCodes((previous) => {
    const next = [code, ...previous.filter((item) => item !== code)].slice(0, 12);
    try { localStorage.setItem("netinho-recent-products", JSON.stringify(next)); } catch { /* storage unavailable */ }
    return next;
  });
  const toggleCompare = (id: string) => setCompared((previous) => {
    if (previous.includes(id)) return previous.filter((item) => item !== id);
    if (previous.length >= 3) { toast.info("Compare até 3 peças por vez."); return previous; }
    return [...previous, id];
  });
  const [filterMode, setFilterMode] = useState("relevantes");
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("netinho-catalog-favorites") || "[]") as string[]; }
    catch { return []; }
  });
  const draft = useDraft();
  const toggleFavorite = (id: string) => {
    setFavorites((previous) => {
      const next = previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id];
      try { localStorage.setItem("netinho-catalog-favorites", JSON.stringify(next)); } catch { /* storage unavailable */ }
      return next;
    });
  };
  const filterOptions = [
    ["menor", "Preço menor"], ["maior", "Preço maior"], ["relevantes", "Relevantes"],
  ] as const;
  const { data: products = [], isLoading, error, refetch } = useQuery(productsQuery);
  const { data: registeredCategories = [], error: categoriesError, refetch: refetchCategories } = useQuery(categoriesQuery);
  const { data: access } = useQuery(accessQuery);
  const canSell = access?.can_sell === true || access?.level === 1;
  const { data: visitorAvatar } = useQuery({
    queryKey: ["catalog-visitor-avatar"],
    enabled: !canSell,
    staleTime: 120000,
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      const picture = data.user?.user_metadata?.["avatar_url"] ?? data.user?.user_metadata?.["picture"];
      return typeof picture === "string" && picture.startsWith("https://") ? picture : null;
    },
  });
  const visibleFilterOptions = filterOptions;
  const { data: campaignOffers = [], isLoading: campaignLoading } = useQuery({ queryKey: ["fco-campaign-10-2026"], queryFn: readOffers, staleTime: Infinity });

  useEffect(() => {
    setManufacturer("FCO");
    setQ("");
    setSearchInput("");
    setHasSelectedCategory(false);
    setCategory("all");
    setVehicleBrand("all");
    setVehicleModel("all");
    setPage(1);
  }, [search.marca, search.q]);

  const localFco = useMemo(() => {
    const registeredFcoCodes = new Set(products.filter((p) => (p.manufacturer ?? "FCO") === "FCO").map((p) => p.code.toUpperCase()));
    return campaignOffers.filter(([code]) => !registeredFcoCodes.has(code.toUpperCase())).map(([code, application, price, stock]) => ({
    id: `fco-campaign-${code}`, code, application, refs: "",
    categories: { name: "Caixas de direção" }, category_id: "fco-campaign",
    manufacturer: "FCO" as const, image_url: null, catalog_page: null,
    price_cash: null, price_30: null, price_30_45_60: price,
    price_30_45_60_75: null, price_note: "Campanha outubro/2026", search_text: null,
    stock, active: true, brand: "FCO", created_at: "", updated_at: "", localOnly: true,
  })) as CatalogProduct[];
  }, [campaignOffers, products]);
  const combined = useMemo(() => {
    // Indexa os códigos HD uma vez, evitando percorrer todos os produtos
    // para cada item do catálogo local.
    const hdCodes = new Set(products.filter((p) => p.manufacturer === "HD").map((p) => p.code));
    return [
      ...products,
      ...localFco,
      ...localHd.filter((hd) => !hdCodes.has(hd.code)),
    ];
  }, [products, localFco]);
  const categoryCounts = useMemo(() => {
    const eligible = combined.filter((p) => p.active !== false && (manufacturer === "all" || (p.manufacturer ?? "FCO") === manufacturer) && catalogProductMatches(p, dq));
    const counts = new Map<string, number>();
    for (const p of eligible) {
      const name = p.categories?.name;
      if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return { total: eligible.length, counts };
  }, [combined, manufacturer, dq]);
  const categories = useMemo(() => [...categoryCounts.counts.keys()].filter(name => name.trim().length > 0).sort((a,b) => a.localeCompare(b,"pt-BR")), [categoryCounts]);
  useEffect(() => {
    if (category !== "all" && !categoryCounts.counts.has(category)) { setCategory("all"); setVehicleBrand("all"); setVehicleModel("all"); setPage(1); }
  }, [category, categoryCounts]);
  const availableVehicleBrands = useMemo(() => {
    // Uma única passagem pelos produtos elegíveis, sem repetir filtros para cada marca.
    const counts = new Map<string, number>();
    for (const product of combined) {
      if (product.active === false || (manufacturer !== "all" && (product.manufacturer ?? "FCO") !== manufacturer) || (category !== "all" && product.categories?.name !== category) || !catalogProductMatches(product, dq)) continue;
      const application = product.application ?? "";
      for (const brand of vehicleBrands) {
        if (brand.pattern.test(application)) counts.set(brand.name, (counts.get(brand.name) ?? 0) + 1);
      }
    }
    return vehicleBrands.map((brand) => ({ ...brand, count: counts.get(brand.name) ?? 0 })).filter((brand) => brand.count > 0);
  }, [combined, manufacturer, category, dq]);
  const selectedVehicleBrand = useMemo(() => vehicleBrands.find((brand) => brand.name === vehicleBrand), [vehicleBrand]);
  const availableVehicleModels = useMemo(() => {
    const modelBrand = vehicleBrand === "all" ? availableVehicleBrands[0]?.name : vehicleBrand;
    if (!modelBrand) return [];
    const modelBrandPattern = vehicleBrands.find(brand => brand.name === modelBrand)?.pattern;
    const counts = new Map<string, number>();
    for (const product of combined) {
      if (product.active === false || (manufacturer !== "all" && (product.manufacturer ?? "FCO") !== manufacturer) || (category !== "all" && product.categories?.name !== category) || !catalogProductMatches(product, dq)) continue;
      const application = product.application ?? "";
      if (!modelBrandPattern?.test(application)) continue;
      for (const model of vehicleModels[modelBrand] ?? []) {
        if (mentionsModel(application, model)) counts.set(model, (counts.get(model) ?? 0) + 1);
      }
    }
    return [...counts].map(([name, count]) => ({name, count})).sort((a,b) => a.name.localeCompare(b.name,"pt-BR"));
  }, [combined, manufacturer, category, dq, vehicleBrand, availableVehicleBrands]);
  // Primeira marca disponível: usada quando nenhuma marca foi escolhida ainda.
  const firstVehicleBrand = availableVehicleBrands[0]?.name;

  // Busca global por código, referência, peça ou veículo, respeitando o catálogo habilitado.
  const liveResults = useMemo(() => {
    const term = searchInput.trim();
    if (!term || !/[\p{L}\p{N}]/u.test(term)) return [];
    const normalized = term.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
    const key = compactRef(term);
    const eligible = combined.filter((p) => p.active !== false && (manufacturer === "all" || (p.manufacturer ?? "FCO").trim().toUpperCase() === manufacturer));
    // Um código próprio completo deve devolver a peça exata, não a lista inteira.
    if (key.length >= 3 && /\d/.test(key) && !brandReferenceTerm(term)) {
      const exact = eligible.filter(p => compactRef(p.code) === key);
      if (exact.length) return exact;
    }
    const matches = eligible.filter((p) => catalogProductMatches(p, term) ||
      (normalized.length > 0 && (p.code ?? "").toLocaleLowerCase("pt-BR").startsWith(normalized)));
    const rank = (p: CatalogProduct) => {
      const code = (p.code ?? "").toLocaleLowerCase("pt-BR");
      const text = [p.application, p.refs, p.categories?.name, p.search_text].filter(Boolean).join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
      if (code === normalized) return 0;
      if (exactCatalogReference(p, term)) return 1;
      if (code.startsWith(normalized)) return 2;
      if (code.includes(normalized)) return 3;
      if (text.startsWith(normalized)) return 4;
      return 5;
    };
    return matches.sort((a, b) => rank(a) - rank(b) || a.code.localeCompare(b.code, "pt-BR"));
  }, [combined, searchInput, manufacturer]);
  const livePreview = useMemo(() => liveResults.slice(0, 8), [liveResults]);

  const list = useMemo(() => {
    // Índices temporários evitam percorrer favoritos e itens do pedido para cada peça.
    const favoriteIds = filterMode === "favoritos" ? new Set(favorites) : null;
    const orderProductIds = filterMode === "compras" ? new Set(draft.items.map((item) => item.productId)) : null;
    const recentPositions = filterMode === "recentes" ? new Map(recentCodes.map((code, index) => [code, index])) : null;
    const matching = combined.filter((p) =>
      (manufacturer === "all" || (p.manufacturer ?? "FCO") === manufacturer) && (category === "all" || p.categories?.name === category) && (vehicleBrand === "all" || selectedVehicleBrand?.pattern.test(p.application ?? "")) && (vehicleModel === "all" || mentionsModel(p.application ?? "", vehicleModel)) && catalogProductMatches(p, dq));
    const selected = matching.filter((p) => {
      if (filterMode === "recentes") return recentPositions?.has(p.code) === true;
      if (filterMode === "disponiveis") return p.stock > 0;
      if (filterMode === "favoritos") return favoriteIds?.has(p.id) === true;
      if (filterMode === "compras") return orderProductIds?.has(p.id) === true;
      if (filterMode === "ofertas") return /oferta|promo[cç][aã]o|campanha/i.test(p.price_note ?? "");
      if (filterMode === "saldao") return /sald[aã]o|liquida[cç][aã]o|queima de estoque/i.test(p.price_note ?? "");
      return true;
    });
    if (filterMode === "menor" || filterMode === "maior") {
      return [...selected].sort((a, b) => {
        const aPrice = a.price_cash, bPrice = b.price_cash;
        if (aPrice == null) return 1;
        if (bPrice == null) return -1;
        return filterMode === "menor" ? aPrice - bPrice : bPrice - aPrice;
      });
    }
    if (filterMode === "recentes") return [...selected].sort((a, b) => (recentPositions?.get(a.code) ?? Infinity) - (recentPositions?.get(b.code) ?? Infinity));
    return selected;
  }, [combined, manufacturer, category, vehicleBrand, vehicleModel, selectedVehicleBrand, dq, filterMode, favorites, draft.items, recentCodes]);
  const searching = searchInput.trim().length > 0;
  const visibleProducts = searching ? liveResults : list;
  const showProducts = searching || hasSelectedCategory || vehicleBrand !== "all";
  const pageCount = Math.max(1, Math.ceil(visibleProducts.length / 24));
  const currentPage = Math.min(page, pageCount);
  const reset = () => { setFilterMode("relevantes"); setQ(""); setSearchInput(""); setManufacturer("FCO"); setCategory("all"); setVehicleBrand("all"); setVehicleModel("all"); setHasSelectedCategory(false); setPage(1); };
  const comparedProducts = compared.map((id) => combined.find((product) => product.id === id)).filter((p): p is CatalogProduct => !!p);
  const categoryIcon = (name: string) => /freio|disco|pastilha/i.test(name) ? Disc3 : /motor|coxim|embreagem/i.test(name) ? Cog : /suspens|amortec/i.test(name) ? Gauge : /elétr|eletr|igni|bobina/i.test(name) ? Zap : /filtro/i.test(name) ? Filter : /direç|direc/i.test(name) ? CarFront : /bateria/i.test(name) ? BatteryCharging : /rolamento/i.test(name) ? CircleDot : Settings2;

  return (
    <div className="catalog-showcase mx-auto w-full max-w-6xl space-y-2 bg-[#f1f1f1] px-2 pt-1 pb-28 text-[#102a52] sm:px-6 sm:pt-4 sm:pb-32">
      <section role="search" aria-label="Procurar peças no catálogo" className="sticky top-0 z-40 rounded-xl border-2 border-[#d4af37] bg-white p-2 shadow-md">
        <label htmlFor="catalog-search-top" className="mb-1 block px-1 text-xs font-extrabold uppercase tracking-wide text-[#102a52]">Procurar peça</label>
        <div className="flex items-center gap-2">
          <Search size={21} className="ml-1 shrink-0 text-[#102a52]" aria-hidden="true" />
          <input id="catalog-search-top" type="search" value={searchInput} onFocus={() => setSearchFocused(true)} onBlur={() => { if (liveResults.length > 0) rememberSearch(searchInput); setSearchFocused(false); }} onKeyDown={(event) => { if (event.key === "Enter") { if (liveResults.length > 0) rememberSearch(searchInput); event.currentTarget.blur(); } }} onChange={(event) => { setSearchInput(event.target.value); setQ(event.target.value); setPage(1); }} placeholder="Código, peça, referência ou veículo" autoComplete="off" className="h-11 min-w-0 flex-1 rounded-lg border border-[#c7d8eb] bg-white px-3 text-base text-[#102a52] outline-none focus:border-[#102a52] focus:ring-2 focus:ring-[#d4af37]" />
          {searchInput && <button type="button" onClick={() => { setSearchInput(""); setQ(""); setPage(1); }} aria-label="Limpar pesquisa" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#e8eef5] text-[#102a52]"><X size={19}/></button>}
        </div>
        {searchFocused && !searchInput.trim() && recentSearches.length > 0 && (
          <div className="mt-2 border-t border-[#dce3eb] pt-2">
            <p className="mb-1 px-1 text-xs font-bold text-[#102a52]">Últimas 4 peças procuradas</p>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((term) => (
                <button key={term} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => chooseRecentSearch(term)} className="rounded-lg border border-[#c7d8eb] bg-[#f1f1f1] px-3 py-2 text-left text-sm font-semibold text-[#102a52] hover:border-[#d4af37]">{term}</button>
              ))}
            </div>
          </div>
        )}
      </section>
      {!canSell && (
        <aside role="note" aria-label="Orientação para visitantes" className="netinho-visitor-notice relative isolate w-full overflow-hidden rounded-xl border-2 border-[#ffd447] bg-[#b31320] px-3 py-3 shadow-[0_5px_18px_rgba(140,0,15,0.3)] sm:px-5 sm:py-4" style={{ backgroundColor: "#b31320", color: "#ffe45c" }}>
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#ffe45c] bg-[#fff5cc] shadow-sm sm:h-14 sm:w-14" aria-label="Foto do usuário visitante">
              {visitorAvatar ? <img src={visitorAvatar} alt="Foto do usuário visitante" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <UserRound size={28} strokeWidth={2} className="text-[#b31320]" aria-hidden="true" />}
            </div>
            <p className="min-w-0 flex-1 text-[13px] font-semibold leading-relaxed text-[#ffe45c] sm:text-base">
              <strong className="font-black text-[#fff2a0]">Visitante:</strong> Catálogo liberado para consulta.<br />Para vender, toque em <strong className="font-black text-[#fff2a0]">Usuário e Cadastre-se.</strong>
            </p>
          </div>
        </aside>
      )}
      {!searchInput.trim() && <>
      <section className="mt-2" aria-label="Buscar peças por representação">
        <p className="mb-2 border-b border-[#c7d8eb] pb-2 text-sm font-extrabold uppercase tracking-wide text-[#102a52]"><span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-b from-[#ffda5a] to-[#d59a05] text-[#09254d] shadow-sm">1</span>CATÁLOGO</p>
        <nav className="grid grid-cols-2 gap-2.5" aria-label="Filtro por representação">
          <button
            type="button"
            aria-pressed={false}
            aria-label="Todos"
            disabled
            title="Todos os catálogos indisponível no momento"
            className="relative flex aspect-square w-full max-w-[160px] items-center justify-center justify-self-center overflow-hidden rounded-xl border border-[#f1f1f1] bg-[#f1f1f1] p-2 text-center disabled:cursor-not-allowed"
          >
            <img src="/images/brands/catalogo-todos.webp" alt="Todos os catálogos" loading="lazy" decoding="async" className="h-full w-full object-contain" />
          </button>
          <button
            type="button"
            aria-pressed={manufacturer === "FCO"}
            aria-label="FCO"
            title="Exibir peças FCO"
            onClick={() => { setManufacturer("FCO"); setCategory("all"); setVehicleBrand("all"); setVehicleModel("all"); setHasSelectedCategory(false); setPage(1); }}
            className={`relative flex aspect-square w-full max-w-[160px] items-center justify-center justify-self-center overflow-hidden rounded-xl border bg-[#f1f1f1] p-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102a52] ${manufacturer === "FCO" ? "border-[#102a52] ring-2 ring-[#102a52]/40" : "border-[#f1f1f1] hover:border-[#102a52]"}`}
          >
            <img src="/images/brands/FCO_logo_web.webp" alt="FCO" loading="lazy" decoding="async" className="block h-[60%] w-[60%] max-h-[60%] max-w-[60%] object-contain" />
          </button>
        </nav>
      </section>

      <p className="mb-2 mt-2 border-b border-[#c7d8eb] pb-2 text-sm font-extrabold uppercase tracking-wide text-[#102a52]"><span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-b from-[#ffda5a] to-[#d59a05] text-[#09254d] shadow-sm">2</span>CATEGORIA</p><nav className="catalog-category-filters" aria-label="Categorias de peças">
        {categoryCounts.total > 0 && <div className="catalog-category-item">
          <button type="button" aria-label="Todas as peças" title="Todas as peças" className="category-with-photo relative" aria-pressed={category === "all"} onClick={() => { setCategory("all"); setHasSelectedCategory(true); setPage(1); }}><img src="/images/categorias/todas%20as%20pe%C3%A7as.webp" alt="Todas as peças" loading="eager" decoding="async" className="catalog-category-photo !w-full !h-full !max-w-none !max-h-none !rounded-none !object-contain" /></button>
          <span className="catalog-category-count">{categoryCounts.total} Itens</span>
        </div>}
        {categories.map((name) => {
          const Icon = categoryIcon(name);
          const photo = categoryPhoto(name);
          return <div key={name} className="catalog-category-item">
            <button type="button" aria-label={displayCategoryName(name)} title={displayCategoryName(name)} className={photo ? "category-with-photo relative" : "relative"} aria-pressed={category === name} onClick={() => { setCategory(name); setVehicleBrand("all"); setVehicleModel("all"); setHasSelectedCategory(true); setPage(1); }}>
              {photo ? <span className="relative flex h-full w-full items-center justify-center"><Icon size={48} strokeWidth={1.8} aria-hidden="true" className="absolute text-slate-500" /><img src={photo} alt={displayCategoryName(name)} loading="lazy" decoding="async" className="catalog-category-photo relative z-10 !w-full !h-full !max-w-none !max-h-none !rounded-none !object-contain" onError={(event) => { event.currentTarget.style.display = "none"; }} /></span> : <Icon size={48} strokeWidth={1.8} aria-hidden="true" />}
            </button>
            <span className="catalog-category-count">{categoryCounts.counts.get(name) ?? 0} Itens</span>
          </div>;
        })}
      </nav>
      <p className="mb-3 mt-5 border-b border-[#c7d8eb] pb-2 text-sm font-extrabold uppercase tracking-wide text-[#102a52]"><span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-b from-[#ffda5a] to-[#d59a05] text-[#09254d] shadow-sm">3</span>MONTADORA</p>
      <nav aria-label="Filtrar peças por montadora" className="mb-2 flex w-full snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain rounded-xl bg-transparent px-0 py-2 [scrollbar-width:thin]">
        {availableVehicleBrands.map((brand) => {
          const selected = vehicleBrand === brand.name;
          return <div key={brand.name} className="flex w-[calc((100%-20px)/3)] max-w-[120px] shrink-0 snap-start flex-col items-center gap-1.5">
            <button
              type="button"
              title={`Ver peças para ${brand.name}`}
              aria-label={`Ver ${brand.count} peças para ${brand.name}`}
              aria-pressed={selected}
              onClick={() => { setVehicleBrand(selected ? "all" : brand.name); setVehicleModel("all"); setHasSelectedCategory(true); setPage(1); }}
              className={`group relative block aspect-square w-full overflow-hidden rounded-xl border bg-white shadow-sm transition-all duration-200 hover:border-[#d4af37] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] ${selected ? "border-[#d4af37] ring-2 ring-[#d4af37]/50" : "border-[#d9dee6]"}`}
            >
              <img
                src={catalogBrandLogoFiles[brand.slug] ? `/images/logos-montadoras/${catalogBrandLogoFiles[brand.slug]}` : `https://cdn.simpleicons.org/${brand.slug}/${brand.color}`}
                alt={brand.name}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-contain object-center p-3 transition-transform duration-300 group-hover:scale-105"
              />
            </button>
            <span className="text-center text-[12px] font-extrabold leading-tight text-[#102a52]">{brand.count} peças</span>
          </div>;
        })}
      </nav>
      {availableVehicleBrands.length > 0 && <section aria-label="Modelos dos veículos" className="mb-4">
        <p className="mb-3 border-b border-[#c7d8eb] pb-2 text-sm font-extrabold uppercase tracking-wide text-[#102a52]"><span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-b from-[#ffda5a] to-[#d59a05] text-[#09254d] shadow-sm">4</span>VEÍCULO</p>
        {(vehicleBrand === "all" ? availableVehicleModels.slice(0,3) : availableVehicleModels).length ? <div className="flex w-full snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:thin]">
          {(vehicleBrand === "all" ? availableVehicleModels.slice(0,3) : availableVehicleModels).map((model) => <div key={model.name} className="flex w-[calc((100%-20px)/3)] max-w-[120px] shrink-0 snap-start flex-col items-center gap-1">
            <button type="button" aria-pressed={vehicleModel === model.name} onClick={() => { if(vehicleBrand === "all") {if(firstVehicleBrand) {setVehicleBrand(firstVehicleBrand);setVehicleModel(model.name);}} else {setVehicleModel(vehicleModel === model.name ? "all" : model.name);} setHasSelectedCategory(true); setPage(1); }} className={`group flex aspect-square w-full flex-col items-center justify-between gap-1 overflow-hidden rounded-xl border-2 bg-[#f1f1f1] px-1 pb-2 pt-1 text-center shadow-[0_4px_10px_rgba(0,51,111,0.14)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${vehicleModel === model.name ? "border-[#e8ab16] ring-2 ring-[#ffdc55]" : "border-[#c7d9ed] hover:border-[#d4af37]"}`}>
              <div className="flex h-[84px] w-full items-center justify-center overflow-hidden rounded-lg"><VehicleModelPicture name={model.name} brand={vehicleBrand === "all" ? firstVehicleBrand ?? "" : vehicleBrand} /></div>
              <span className="w-full truncate px-1 text-[12px] font-extrabold leading-tight text-[#102a52]" title={model.name}>{model.name}</span>
            </button>
            <span className="text-center text-[12px] font-bold leading-tight text-[#102a52]">{model.count} peças</span>
          </div>)}
        </div> : <p className="text-xs text-[#102a52]">Nenhum modelo identificado nas aplicações cadastradas para esta marca.</p>}
      </section>}
      </>}
      {searchInput.trim() && <p role="status" aria-live="polite" className="mt-3 mb-2 text-sm font-bold text-[#102a52]">{isLoading ? "Procurando peças..." : `${visibleProducts.length} ${visibleProducts.length === 1 ? "peça encontrada" : "peças encontradas"} para “${searchInput.trim()}”`}</p>}
      {categoriesError && <div role="alert" className="rounded-xl border border-amber-400/30 p-4 text-sm">Não foi possível carregar todas as categorias. <button type="button" className="font-bold underline" onClick={() => void refetchCategories()}>Tentar novamente</button></div>}
      {error && <div role="alert" className="rounded-xl border border-amber-400/30 p-4 text-sm">Não foi possível carregar todas as peças. <button type="button" className="font-bold underline" onClick={() => refetch()}>Tentar novamente</button></div>}
      {(isLoading || campaignLoading) && <p role="status" className="text-sm">Carregando catálogo...</p>}
      {showProducts && (visibleProducts.length ? (
        <ul className="catalog-product-grid grid grid-cols-1 gap-4">
          {visibleProducts.slice((currentPage - 1) * 24, currentPage * 24).map((p) => <CatalogCard key={p.id} p={p} isFavorite={favorites.includes(p.id)} onToggleFavorite={() => toggleFavorite(p.id)} isCompared={compared.includes(p.id)} onToggleCompare={() => toggleCompare(p.id)} onView={() => recordViewed(p.code)}/>)}
        </ul>
      ) : !isLoading && <div className="surface-card p-10 text-center"><PackageSearch className="mx-auto text-primary" size={36}/><p className="mt-3 font-bold">Nenhuma peça encontrada.</p><button type="button" className="mt-3 underline" onClick={() => { setCategory("all"); setHasSelectedCategory(true); setPage(1); }}>Mostrar todas</button></div>)}
      {showProducts && pageCount > 1 && <nav aria-label="Páginas do catálogo" className="flex flex-col items-center gap-2 pb-5">
        <div className="flex items-center justify-center gap-4">
        <button type="button" disabled={currentPage === 1} onClick={() => { setPage(currentPage - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="rounded-xl border border-[#a7c1e5] bg-[#eaf2ff] px-4 py-3 font-bold text-[#102a52] disabled:opacity-40">Anterior</button>
        <span className="text-sm font-bold">{currentPage} de {pageCount}</span>
        <button type="button" disabled={currentPage === pageCount} onClick={() => { setPage(currentPage + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="rounded-xl border border-[#a7c1e5] bg-[#eaf2ff] px-4 py-3 font-bold text-[#102a52] disabled:opacity-40">Próxima</button>
        </div>
        <p aria-live="polite" className="rounded-lg bg-[#102a52] px-4 py-2 text-center text-sm font-extrabold text-[#39FF14]">{Math.min(24, visibleProducts.length - (currentPage - 1) * 24)} {Math.min(24, visibleProducts.length - (currentPage - 1) * 24) === 1 ? "peça nesta página" : "peças nesta página"}</p>
      </nav>}
    </div>
  );
}

function CatalogCard({ p, isFavorite, onToggleFavorite, isCompared, onToggleCompare, onView }: { p: CatalogProduct; isFavorite: boolean; onToggleFavorite: () => void; isCompared: boolean; onToggleCompare: () => void; onView: () => void }) {
  const [details, setDetails] = useState(false);
  const [promotionBusy, setPromotionBusy] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: access } = useQuery(accessQuery);
  const canSell = access?.can_sell === true || access?.level === 1;
  const isAdmin = access?.level === 1;
  const promotionType = /sald[aã]o|liquida[cç][aã]o|queima de estoque/i.test(p.price_note ?? "") ? "saldao" : /oferta|promo[cç][aã]o|campanha/i.test(p.price_note ?? "") ? "oferta" : "normal";
  async function setPromotion(type: "normal" | "oferta" | "saldao") {
    if (!isAdmin || p.localOnly || promotionBusy) return;
    setPromotionBusy(true);
    const note = type === "normal" ? null : type === "oferta" ? "Oferta" : "Saldão";
    const { error } = await supabase.from("products").update({ price_note: note }).eq("id", p.id);
    setPromotionBusy(false);
    if (error) { toast.error("Não foi possível atualizar a campanha: " + error.message); return; }
    await qc.invalidateQueries({ queryKey: ["products"] });
    toast.success(type === "normal" ? "Campanha removida." : "Produto marcado como " + (type === "oferta" ? "Oferta" : "Saldão") + ".");
  }
  const [showContact, setShowContact] = useState(false);
  const [city, setCity] = useState("");
  const { data: representatives = [], isError: representativesError } = useQuery({
    queryKey: ["public-sales-contacts"],
    enabled: showContact,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("commercial_representatives")
        .select("id,full_name,email,phone").eq("active", true).order("full_name");
      if (error) throw error;
      return (data ?? []).filter((seller) => !!seller.phone);
    },
  });

  const { data: regions = [] } = useQuery({
    queryKey: ["public-representative-regions"],
    enabled: showContact,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("representative_profiles").select("email,region");
      if (error) throw error;
      return data ?? [];
    },
  });
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const matchedRepresentatives = city.trim().length >= 2 ? representatives.filter((seller) =>
    regions.some((region) => region.email?.toLowerCase() === seller.email?.toLowerCase() &&
      normalize(region.region).includes(normalize(city)))
  ) : [];
  function whatsapp(phone: string) {
    const number = phone.replace(/\D/g, "");
    const target = number.length === 10 || number.length === 11 ? "55" + number : number;
    const message = "Olá! Tenho interesse na peça " + p.code + " (" + (p.manufacturer ?? "FCO") + ") do catálogo Netinho Auto Parts. Gostaria de falar com um vendedor sobre a compra. Minha cidade é " + (city.trim() || "não informada") + ".";
    window.open("https://wa.me/" + target + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  }
  function buy() {
    if (!canSell) return;
    if (p.manufacturer === "HD") { toast.info("HD Embreagens: em breve."); void navigate({ to: "/pedido" }); return; }
    const prices = { cash: p.price_cash ?? 0, "30": p.price_30, "30_45_60": p.price_30_45_60, "30_45_60_75": p.price_30_45_60_75 };
    if (Object.values(prices).every((value) => value == null)) {
      toast.info("Peça com preço indisponível. Confirme o valor com a distribuidora antes de concluir o pedido.");
    }
    if (p.id.startsWith("fco-campaign-")) {
      void navigate({ to: "/pedido" });
      return;
    }
    if (p.localOnly) {
      toast.info("Esta peça ainda não está cadastrada para pedidos. Consulte a distribuidora.");
      void navigate({ to: "/pedido" });
      return;
    }
    const draft = draftActions.get();
    if (draft.kind === "orcamento" && draft.items.length > 0 && !window.confirm("Transformar o orçamento em andamento em venda?")) return;
    const term = prices[draft.paymentTerm] != null ? draft.paymentTerm : (prices.cash != null ? "cash" : prices["30"] != null ? "30" : prices["30_45_60"] != null ? "30_45_60" : "30_45_60_75");
    draftActions.update({ kind: "pedido", paymentTerm: term });
    draftActions.addItem({ productId: p.id, code: p.code, category: `${brand} · ${p.categories?.name ?? "Peça automotiva"}`, application: p.application ?? "", prices, quantity: 1 });
    toast.success(`Peça ${p.code} adicionada ao pedido.`);
    void navigate({ to: "/pedido" });
  }
  const brand = p.manufacturer ?? "FCO";
  const img = p.image_url || categoryPhoto(p.categories?.name ?? "") || partImage(p.categories?.name);
    return <li className="catalog-product-card catalog-product-card--compact catalog-product-card--glossy surface-card grid min-w-0 grid-cols-[minmax(96px,32%)_minmax(0,1fr)] items-start gap-2 overflow-hidden rounded-xl p-2 sm:grid-cols-[minmax(135px,29%)_minmax(0,1fr)] sm:gap-3 sm:p-3">
    <div className="catalog-card-image-col min-w-0 self-stretch">
      <div className="product-visual catalog-card-piece-image w-full" aria-label={`Imagem da peça ${p.code}`}>{img ? <img src={img} alt={`Peça ${brand} ${p.code}`} loading="lazy" decoding="async"/> : <PackageSearch size={45} className="text-zinc-400"/>}</div>
    </div>

    {showContact && <div className="rounded-xl border-2 border-[#a7c1e5] bg-[#f4f8ff] p-3 text-[#102a52]" role="group" aria-label={"Contato para comprar " + p.code}>
      <div className="mb-2 flex items-start justify-between gap-2"><p className="font-extrabold">Deseja comprar a peça {p.code}?</p><button type="button" aria-label="Fechar opções de contato" onClick={() => setShowContact(false)}><X size={20}/></button></div>
      <label htmlFor={"city-" + p.id} className="mb-1 block text-sm font-bold">Qual é a sua cidade?</label>
      <input id={"city-" + p.id} value={city} onChange={(event) => setCity(event.target.value)} placeholder="Digite sua cidade" autoComplete="address-level2" className="mb-3 min-h-12 w-full rounded-lg border border-[#a7c1e5] bg-white px-3 text-[#102a52]" />
      <p className="mb-3 text-sm">Representantes que atendem sua cidade, quando cadastrados. A peça escolhida irá na mensagem.</p>
      {matchedRepresentatives.map((seller) => <button key={seller.id} type="button" onClick={() => whatsapp(seller.phone!)} className="mb-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#a7c1e5] bg-white p-2 text-sm font-bold text-[#102a52]"><MessageCircle size={18}/> {seller.full_name}</button>)}
      {city.trim().length >= 2 && matchedRepresentatives.length === 0 && <p className="mb-2 text-sm">Nenhum representante localizado para essa cidade. Consulte o atendimento Netinho.</p>}
      <button type="button" onClick={() => whatsapp("5515992458492")} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#137c45] p-3 text-center text-sm font-extrabold text-white"><MessageCircle size={20}/> Falar com o atendimento Netinho</button>
      {representativesError && <p className="mt-2 text-xs">A lista de representantes não está disponível. Utilize o atendimento Netinho.</p>}
    </div>}
    <div className="catalog-card-info catalog-card-glossy-content flex min-w-0 flex-col gap-2 px-1 py-0.5">
       <div className="catalog-card-top-actions flex min-w-0 items-start justify-between gap-2">
         <div className="catalog-card-brand-logos flex min-w-0 flex-1 items-center gap-2">
           <div className="flex w-full min-w-0 flex-wrap items-center justify-center gap-2">
             <div className="flex min-w-0 justify-center">
               <div className="catalog-card-montadora-logo min-w-0"><VehicleBrandIcons application={p.application} /></div>
             </div>
             {brand.trim().toUpperCase() === "FCO" && (
               <div className="flex min-w-0 flex-wrap items-center justify-center gap-2">
                 <span className="inline-flex items-center justify-center">
                   <img src="/images/brands/FCO_logo_web.webp" alt="FCO Automotive" width={300} height={165} className="catalog-card-fco-original-logo" loading="lazy" decoding="async" />
                 </span>
                 {getIdentifiedReferences(p).map(ref => (
                   <span key={ref.brand + ref.code} title="Marca da referência identificada; confira a aplicação com o fabricante." className="flex min-w-0 flex-col items-center text-center text-xs font-bold text-[#102a52]">
                     <ReferenceBrandLogo brand={ref.brand} />
                     <span className="break-all">{ref.code}</span>
                   </span>
                 ))}
               </div>
             )}
           </div>
         </div>
         <button type="button" disabled={!canSell} aria-label={`Ver ficha técnica da peça ${p.code}`} title="Ficha técnica" aria-expanded={canSell && details} onClick={() => { if (!canSell) return; if (!details) onView(); setDetails(!details); }} className={`catalog-card-icon-button catalog-card-glossy-ficha flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${canSell ? "border-[#102a52] bg-[#102a52] text-white" : "cursor-not-allowed border-slate-300 bg-slate-200 text-slate-400"}`}><ClipboardList size={21} aria-hidden="true" /></button>
       </div>
       <div className="catalog-card-price-area mt-auto min-w-0">
         <div className="catalog-card-price-row catalog-card-glossy-price-row flex min-w-0 items-center justify-between gap-2">
           <div className="catalog-card-price-stack min-w-0"><div className="catalog-card-price-plaque min-w-0"><strong ref={(node) => { if (node) { const hasPrice = p.price_cash != null && Number.isFinite(Number(p.price_cash)) && Number(p.price_cash) > 0; const color = hasPrice ? "#FFD54A" : "#39FF14"; node.style.setProperty("color", color, "important"); node.style.setProperty("-webkit-text-fill-color", color, "important"); } }} className="catalog-card-featured-price catalog-card-glossy-price min-w-0 whitespace-nowrap font-black leading-tight" style={p.price_cash != null && Number.isFinite(Number(p.price_cash)) && Number(p.price_cash) > 0 ? { color: "#FFD54A", WebkitTextFillColor: "#FFD54A", textShadow: "0 1px 2px rgba(0,0,0,.6)" } : { color: "#39FF14", WebkitTextFillColor: "#39FF14", textShadow: "0 0 8px rgba(57,255,20,.45)" }}>{p.price_cash != null && Number.isFinite(Number(p.price_cash)) && Number(p.price_cash) > 0 ? brl(Number(p.price_cash)) : "Sob consulta"}</strong>{p.price_cash != null && Number.isFinite(Number(p.price_cash)) && Number(p.price_cash) > 0 && <span className="catalog-card-cash-condition">Condição à vista</span>}</div>{Number(p.ipi_percent) > 0 && <span ref={(node) => { if (node) { node.style.setProperty("color", "#FF0000", "important"); node.style.setProperty("-webkit-text-fill-color", "#FF0000", "important"); } }} className="catalog-card-ipi-label" style={{ color: "#FF0000", WebkitTextFillColor: "#FF0000", fontWeight: 800 }} aria-label={`IPI já incluso de ${Number(p.ipi_percent).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}>IPI já incluso de {Number(p.ipi_percent).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span>}</div>
           <button type="button" onClick={buy} disabled={!canSell} aria-label={`Comprar peça ${p.code}`} title="Adicionar ao pedido" className={`catalog-card-icon-button catalog-card-glossy-cart flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${canSell ? "bg-[#102a52] text-white" : "cursor-not-allowed bg-slate-200 text-slate-400"}`}><ShoppingCart size={22} aria-hidden="true" /></button>
         </div>
       </div>
       {details && <div className="mb-3 space-y-2 rounded-xl border border-[#102a52] bg-[#f1f1f1] p-3 text-sm leading-6 text-[#102a52]" style={{ backgroundColor: "var(--netinho-page-bg, #f1f1f1)", color: "#102a52" }}>
        <p><strong>Código:</strong> {p.code}</p>
        <p><strong>Fabricante:</strong> {p.manufacturer || "Não informado"}</p>
        <p><strong>Categoria:</strong> {displayCategoryName(p.categories?.name || "Não informada")}</p>
        {p.application && <p><strong>Aplicações:</strong> {p.application}</p>}
        {p.refs && <p><strong>Referências:</strong> {p.refs}</p>}
        <p className="text-xs text-[#102a52]">Confira a aplicação e as referências com o fabricante antes de confirmar a compra.</p>
        {canSell && p.catalog_page && <CatalogDownload brand="HD" page={p.catalog_page} className="text-xs underline"/>}
      </div>}
    </div>
  </li>;
}
