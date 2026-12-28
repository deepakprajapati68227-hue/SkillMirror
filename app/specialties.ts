import { domain, fields } from "./fields";
// Same order as the role lists in fields.ts. Each entry distinguishes a concrete work product.
const products = [
  "Predictive model|Trend report|Sampling plan|Data pipeline|Data model|Business dashboard|Data story|Pricing model|Optimisation model|Survey design",
  "Security incident timeline|Controls audit|Alert triage report|Security architecture diagram|Risk treatment plan|Cloud permissions review|Digital evidence log|Privacy impact assessment|Awareness workshop|Risk register",
  "Accessible web interface|API and database design|Application architecture|Cloud deployment plan|Release pipeline|Playable prototype|Mobile app|Test strategy|System requirements|Network diagram",
  "AI product prototype|Model evaluation|Language classification|Image recognition|Robot navigation|Research paper|Model fairness audit|Workflow automation|AI product requirements|Model evaluation rubric",
  "Clinical case discussion|Patient care handover|Oral health education|Medication information|Mobility assessment|Daily living adaptations|Nutrition education|Hearing assessment|Vision screening|Population health report",
  "Supervised case formulation|Listening and reflection|Student support|Performance routines|Employee wellbeing|Child development|Behavioural study|Return-to-work support|Career planning|Literature review",
  "Lesson planning|Academic research|Learning evaluation|Inclusive teaching|Collection management|School improvement|Language practice|Student progression|Staff training|Play-based learning",
  "Community needs assessment|Member engagement|Donor outreach|Youth development|Community organising|Accessibility review|Programme management|Volunteer training|Development planning|Press release",
  "Audit working papers|Financial statement analysis|Insurance modelling|Company valuation|Tax research|Corporate governance|Ledger reconciliation|Audit sampling|Budget planning|Credit assessment",
  "Customer discovery|Product priorities|Business requirements|Process improvement|Workplace policies|Capacity planning|Project scheduling|Sales proposals|Candidate interviews|Store merchandising",
  "Campaign measurement|Brand positioning|Creative copy|Search visibility|Editorial calendar|Community engagement|Advertising strategy|Customer interviews|Experiment design|Media buying",
  "Legal argument|Company law|Judgment analysis|Case research|Legal opinion|Case file organisation|Conflict resolution|Compliance checklist|Courtroom advocacy|Copyright analysis",
  "Public administration|District administration|Public safety|Public policy and diplomacy|Policy evaluation|International relations|City services|Public budgeting|Revenue administration|Governance research",
  "Primary source analysis|Site documentation|Argument analysis|Museum exhibition|Manuscript development|Field notes|Social research|Archival records|Art criticism|Political analysis",
  "Usability study|Interface mockup|Visual identity|Garment pattern|Room layout|Product prototype|Illustrated story|Fabric sample|Animated titles|Manufacturing design",
  "News feature|Edited sequence|Short film|Character motion|Photo essay|Screenplay|Soundscape|Storyboard|Lighting plan|Podcast episode",
  "Structural design|CAD assembly|Mechanical systems|Power distribution|Vehicle dynamics|Circuit design|Process flow|Medical device design|Flight dynamics|Production line",
  "Building plan|Land use map|Garden design|Interior layout|Building survey|Construction drawings|Digital building model|Mobility analysis|Heritage documentation|Lighting layout",
  "Crop planning|Field research|Plant care|Farm budgeting|Soil analysis|Irrigation design|Forest inventory|Food quality|Produce pricing|Rural outreach",
  "Environmental assessment|Habitat conservation|Climate trends|Impact review|Marine ecosystems|Water flow|Wildlife monitoring|Emissions reporting|Energy systems|Ecosystem mapping",
  "Research proposal|Physical modelling|Mathematical reasoning|Material properties|Star mapping|Rock identification|Biodiversity records|Weather analysis|Material testing|Spatial analysis",
  "Flight planning|Traffic coordination|Passenger service|Maintenance records|Flight dispatch|Airport operations|Flight instruction|Safety review|Avionics systems|Aviation weather",
  "Menu planning|Guest experience|Event schedule|Guided tour|Travel itinerary|Restaurant operations|Pastry techniques|Resort management|Catering plan|Guest assistance",
  "Coaching drills|Performance journal|Match analysis|Fitness coaching|Sports rehabilitation|Club operations|Movement education|Sports reporting|Training routines|Sports nutrition",
  "Translation portfolio|Live interpretation|Language analysis|Korean translation|Product localisation|Editorial style|Technical documentation|Timed captions|Literary adaptation|Accessible interpretation",
  "Supply forecasting|Distribution planning|Supplier evaluation|Stock analysis|Warehouse layout|Fleet scheduling|Shipment coordination|Demand modelling|Shipment records|Quality assurance",
].map((s) => s.split("|"));
export function specialty(role: string) {
  const f = domain(role);
  return f ? products[fields.indexOf(f)][f.roles.indexOf(role)] : undefined;
}
export function authority(role: string) {
  if (role === "Doctor")
    return [
      "National Medical Commission",
      "https://nmc.org.in/information-desk-college-and-course-search",
    ];
  if (role === "Chartered Accountant")
    return ["ICAI education and training", "https://www.icai.org/post/19126"];
  if (/^(IAS|IPS|Civil Services) Officer$/.test(role))
    return [
      "UPSC examination notifications",
      "https://www.upsc.gov.in/exam-notification/",
    ];
}
