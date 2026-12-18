/**
 * Eira's animated icons: Lucide's 400 most popular (by lucide.dev's ranking), in that order,
 * then the rest of those the docs use for components.
 *
 * Each entry: [Lucide categories, search tags (_ for spaces), animations]. Animations map a name
 * to steps in the syntax described in generate.mjs; "default" comes first and "draw" is added to
 * every icon. `null` marks an icon written by hand in packages/ui/src/components/ui/icons.
 * Categories and tags come from lucide.dev (ISC License).
 */
export const icons = {
  x: [
    "notifications math",
    "close remove delete cancel clear",
    {
      default: "*:shift rotate=90 | Turns a quarter turn.",
      cross: "0,1:trace stagger=0.12 | Draws one stroke, then the other.",
    },
  ],
  check: ["notifications", "done tick confirm success complete", null],
  search: ["text", "find magnifier lookup zoom", null],
  "chevron-down": [
    "arrows",
    "down expand open dropdown",
    {
      default: "*:nudge y=2 | Nudges down.",
      drop: "*:bounce y=2.5 | Drops and bounces.",
      out: "*:out y=6 | Slides out the bottom and back in from the top.",
    },
  ],
  plus: ["math development cursors", "add new create more", null],
  "chevron-right": [
    "arrows",
    "next forward right",
    {
      default: "*:nudge x=2 | Nudges right.",
      out: "*:out x=6 | Slides out to the right and back in from the left.",
    },
  ],
  info: [
    "accessibility notifications",
    "about help advice information",
    {
      default: "2:bounce y=-2.5; 1:trace | The dot hops as the stem draws in.",
      wiggle: "*:wiggle angle=8 | Rocks side to side.",
    },
  ],
  "arrow-right": ["arrows", "next forward continue direction", null],
  user: [
    "account",
    "person profile account avatar",
    {
      default: "1:bounce y=-2 | The head bobs up.",
      nod: "1:nudge rotate=-12 y=0.5 @b | The head tilts, as if nodding hello.",
      pop: "*:pop scale=1.12 | Pops.",
    },
  ],
  house: [
    "buildings home navigation",
    "home homepage living building",
    {
      default: "*:squash amount=0.12 @b | Squashes and springs back up.",
      door: "0:rise @b | The door rises from the floor.",
    },
  ],
  "circle-check": [
    "notifications",
    "done success confirm complete",
    {
      default: "1:trace | Draws the tick.",
      pop: "*:pop scale=1.15; 1:trace | Pops as the tick draws in.",
    },
  ],
  "map-pin": [
    "navigation travel",
    "location marker place drop",
    {
      default: "*:bounce y=-3 | Hops and lands.",
      wiggle: "*:wiggle angle=12 @b | Rocks on its point.",
    },
  ],
  eye: ["accessibility photography design security", "view see show visible watch", null],
  mail: [
    "mail",
    "email letter message envelope",
    {
      default: "0:flip axis=y @t | The flap opens and closes.",
      send: "*:out x=6 | Flies off to the right and comes back.",
      shake: "*:shake | Shakes.",
    },
  ],
  settings: ["account", "gear cog preferences configuration", null],
  menu: [
    "layout",
    "hamburger navigation bars options",
    {
      default: "0-2:nudge x=3 stagger=0.07 | Each line slides right in turn.",
      squeeze: "0:nudge y=2; 2:nudge y=-2 | The top and bottom lines close in on the middle.",
    },
  ],
  users: [
    "account people",
    "people group team members",
    {
      default:
        "3,0:bounce y=-1.5; 1,2:bounce y=-1.5 delay=0.12 | The front person hops, then the one behind.",
    },
  ],
  star: [
    "social shapes emoji gaming",
    "favourite favorite rating bookmark",
    {
      default: "*:pop scale=1.25 duration=0.5 | Pops.",
      twinkle: "*:shift rotate=72 scale=1.1 | Turns a point over and grows while it plays.",
      spin: "*:spin | Spins round once.",
      wiggle: "*:wiggle angle=12 | Rocks side to side.",
    },
  ],
  sparkles: ["multimedia gaming ai", "magic ai shine glitter", null],
  "chevron-left": [
    "arrows",
    "back previous left",
    {
      default: "*:nudge x=-2 | Nudges left.",
      out: "*:out x=-6 | Slides out to the left and back in from the right.",
    },
  ],
  "file-text": [
    "files text",
    "document page text lines",
    {
      default: "2-4:trace stagger=0.1 | Writes its lines, one after another.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  pencil: [
    "design cursors tools text",
    "edit write change rename",
    {
      default: "*:wiggle angle=8 @bl | Scribbles from its tip.",
      write: "*:shake x=1 y=1 | Shakes, as if writing.",
    },
  ],
  "shield-check": [
    "account security development gaming",
    "secure protected verified safe",
    {
      default: "1:trace | Draws the tick.",
      pop: "*:pop scale=1.12; 1:trace | Pops as the tick draws in.",
    },
  ],
  calendar: [
    "time",
    "date day month schedule event",
    {
      default: "0,1:bounce y=-1.5 stagger=0.1 | Its rings hop, one after the other.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  phone: [
    "connectivity devices communication",
    "call contact telephone",
    {
      default: "*:wiggle angle=12 | Rings, rocking side to side.",
      ring: "*:shake x=1 duration=0.4 | Buzzes.",
    },
  ],
  "circle-x": [
    "math notifications",
    "close cancel remove error",
    {
      default: "1,2:shift rotate=90 | The cross turns a quarter turn.",
      cross: "1,2:trace stagger=0.12 | Draws the cross, one stroke at a time.",
    },
  ],
  download: ["arrows files", "save import export get", null],
  trash: [
    "files mail",
    "delete remove bin discard",
    {
      default: "3,4:shift y=-2.5 rotate=-12 @3,6 | The lid lifts on its hinge.",
      shake: "*:wiggle angle=8 | Rocks side to side.",
    },
  ],
  "square-pen": [
    "text",
    "edit write compose modify",
    {
      default: "1:wiggle angle=8 @bl | The pen scribbles from its tip.",
      write: "1:shake x=1 y=1 | The pen shakes, as if writing.",
    },
  ],
  "arrow-left": [
    "arrows",
    "back previous return direction",
    {
      default: "*:nudge x=-2 | Nudges left.",
      pointing: "0:nudge x=-2 | The head points further left.",
      out: "*:out x=-6 | Slides out to the left and back in from the right.",
    },
  ],
  heart: ["medical social emoji gaming shapes", "like love favourite favorite", null],
  "ellipsis-vertical": [
    "layout",
    "more menu options dots overflow",
    {
      default: "1,0,2:pop scale=1.5 stagger=0.1 | The dots pop, top to bottom.",
      fade: "1,0,2:fade stagger=0.12 | The dots dim, top to bottom.",
    },
  ],
  "log-out": [
    "arrows account",
    "sign_out exit leave quit",
    {
      default: "0,1:nudge x=2 | The arrow nudges out of the door.",
      out: "0,1:out x=5 | The arrow leaves and comes back.",
    },
  ],
  clock: [
    "time",
    "time hour timer duration",
    {
      default: "1:spin @12,12 | The hands turn once round.",
      tick: "1:shift rotate=30 @12,12 | The hands tick on an hour.",
      wiggle: "*:wiggle angle=8 | Rocks side to side.",
    },
  ],
  globe: [
    "navigation connectivity",
    "world web language international",
    {
      default: "1:flip | Its meridian turns, as if the globe were spinning.",
      spin: "*:spin | Spins round once.",
    },
  ],
  "move-right": [
    "arrows",
    "right forward direction",
    {
      default: "*:nudge x=2 | Nudges right.",
      out: "*:out x=6 | Slides out to the right and back in from the left.",
    },
  ],
  "circle-check-big": [
    "notifications",
    "done success confirm complete",
    {
      default: "1:trace | Draws the tick.",
      pop: "*:pop scale=1.15; 1:trace | Pops as the tick draws in.",
    },
  ],
  play: [
    "multimedia",
    "start run video music begin",
    {
      default: "*:nudge x=2 | Nudges forward.",
      pop: "*:pop scale=1.15 | Pops.",
    },
  ],
  "loader-circle": [
    "cursors",
    "loading spinner progress wait",
    {
      default: "*:spin duration=0.9 | Spins once round; looping, it keeps spinning.",
    },
  ],
  ellipsis: [
    "layout development",
    "more menu options dots loading",
    {
      default: "2,0,1:bounce y=-2 stagger=0.1 | The dots hop, left to right.",
      fade: "2,0,1:fade stagger=0.12 | The dots dim, left to right.",
    },
  ],
  send: ["mail communication", "submit message paper_plane email", null],
  copy: ["text", "duplicate clone clipboard", null],
  loader: [
    "cursors",
    "loading spinner progress wait",
    {
      default: "0-7:fade stagger=0.08 duration=0.7 | Its spokes dim in turn, round the clock.",
      spin: "*:spin | Spins once round.",
    },
  ],
  "shopping-cart": [
    "shopping",
    "cart basket checkout ecommerce",
    {
      default: "*:nudge x=2 | Rolls forward a little.",
      roll: "*:out x=7 | Rolls off and comes back.",
      bounce: "1:bounce y=-1.5 | The basket bounces.",
    },
  ],
  "user-round": [
    "account",
    "person profile account avatar",
    {
      default: "0:bounce y=-2 | The head bobs up.",
      nod: "0:nudge rotate=-12 y=0.5 @b | The head tilts, as if nodding hello.",
      pop: "*:pop scale=1.12 | Pops.",
    },
  ],
  "layout-dashboard": [
    "design layout",
    "dashboard panels widgets",
    {
      default: "0-3:pop scale=0.85 stagger=0.07 | Its panels press in, one after another.",
    },
  ],
  bell: ["account notifications", "notification alarm reminder alert", null],
  "calendar-days": [
    "time",
    "date month schedule agenda",
    {
      default: "4-9:pop scale=1.8 stagger=0.05 | The days pop, one after another.",
      rings: "0,1:bounce y=-1.5 stagger=0.1 | Its rings hop, one after the other.",
    },
  ],
  zap: [
    "photography weather devices",
    "lightning flash power energy fast",
    {
      default: "*:flash | Flickers like a spark.",
      pop: "*:pop scale=1.2 duration=0.35 | Pops.",
      shake: "*:shake x=1 duration=0.35 | Crackles side to side.",
    },
  ],
  "circle-question-mark": [
    "accessibility text notifications",
    "help question support faq",
    {
      default: "1,2:wiggle angle=12 | The question mark rocks side to side.",
      bounce: "2:bounce y=-2 | The dot hops.",
    },
  ],
  lock: ["security", "secure password private padlock", null],
  "circle-plus": [
    "math development",
    "add new create",
    {
      default: "1,2:shift rotate=90 | The plus turns a quarter turn.",
      pop: "*:pop scale=1.15 | Pops.",
    },
  ],
  bot: [
    "development social ai",
    "robot ai assistant chatbot",
    {
      default: "4,5:blink | Blinks.",
      antenna: "0:wiggle angle=18 @b | The antenna wobbles.",
    },
  ],
  "rotate-ccw": [
    "arrows design photography",
    "undo reset restart counter-clockwise",
    {
      default: "*:spin turns=-1 | Turns once round, anticlockwise.",
      turn: "*:shift rotate=-90 | Turns a quarter turn back.",
    },
  ],
  bookmark: [
    "account",
    "save favourite mark read_later",
    {
      default: "*:squash amount=0.15 @t | Squashes up from its tip and springs back.",
      pop: "*:pop scale=1.15 | Pops.",
    },
  ],
  "badge-check": [
    "social",
    "verified approved certified",
    {
      default: "1:trace | Draws the tick.",
      spin: "0:spin; 1:trace delay=0.4 | The badge spins round, then the tick draws in.",
    },
  ],
  "arrow-up-right": [
    "arrows",
    "diagonal northeast external",
    {
      default: "*:nudge x=2 y=-2 | Nudges up and to the right.",
      out: "*:out x=5 y=-5 | Flies out up and to the right and comes back.",
    },
  ],
  "refresh-cw": ["arrows", "reload sync update retry", null],
  "external-link": ["arrows text social", "open new_tab outbound link", null],
  link: [
    "text",
    "url chain hyperlink web",
    {
      default: "0:nudge x=1 y=-1; 1:nudge x=-1 y=1 | Its links pull apart and snap back.",
      wiggle: "*:wiggle angle=10 | Rocks side to side.",
    },
  ],
  image: [
    "photography text multimedia files",
    "picture photo gallery",
    {
      default: "1:bounce y=-2 | The sun hops.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  "message-circle": [
    "social communication",
    "chat comment conversation bubble",
    {
      default: "*:wiggle angle=8 @bl | Wobbles on its tail.",
      pop: "*:pop scale=1.12 | Pops.",
    },
  ],
  funnel: [
    "layout",
    "filter hopper sort",
    {
      default: "*:squash amount=0.15 @t | Squeezes up and springs back.",
      wiggle: "*:wiggle angle=8 | Rocks side to side.",
    },
  ],
  "users-round": [
    "account people",
    "people group team members",
    {
      default:
        "1,0:bounce y=-1.5; 2:bounce y=-1.5 delay=0.12 | The front person hops, then the one behind.",
    },
  ],
  handshake: [
    "social finance",
    "agreement deal partnership",
    {
      default: "*:shake x=0 y=1 | Shakes, up and down.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  "circle-user-round": [
    "account",
    "person profile account avatar",
    {
      default: "1,0:bounce y=-1.5 | The person hops inside the circle.",
      pop: "*:pop scale=1.12 | Pops.",
    },
  ],
  list: [
    "text",
    "items bullets options lines",
    {
      default: "3-5:nudge x=2 stagger=0.07 | Its lines slide right, one after another.",
      bullets: "0-2:pop scale=1.8 stagger=0.07 | Its bullets pop, top to bottom.",
    },
  ],
  "sliders-horizontal": [
    "account",
    "settings filters controls adjust",
    {
      default: "2:nudge x=-3; 7:nudge x=3; 3:nudge x=-3 | Its knobs slide along their lines.",
    },
  ],
  upload: [
    "arrows files",
    "send export file",
    {
      default: "0,1:nudge y=-2 | The arrow nudges up.",
      out: "0,1:out y=-5 | The arrow flies up out of the tray and comes back.",
    },
  ],
  "chevron-up": [
    "arrows",
    "up collapse close",
    {
      default: "*:nudge y=-2 | Nudges up.",
      bounce: "*:bounce y=-2.5 | Hops and lands.",
      out: "*:out y=-6 | Slides out the top and back in from the bottom.",
    },
  ],
  activity: [
    "medical account social",
    "pulse heart_rate health fitness",
    {
      default: "*:trace duration=0.9 | Traces its pulse line.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  lightbulb: [
    "photography home",
    "idea tip bright suggestion",
    {
      default: "0:flash | The bulb flickers on.",
      wiggle: "*:wiggle angle=8 @b | Rocks on its base.",
    },
  ],
  "trending-up": [
    "charts arrows",
    "growth increase chart analytics",
    {
      default: "*:nudge x=1.5 y=-1.5 | Nudges up and to the right.",
      trace: "1:trace; 0:trace delay=0.4 | Draws its line, then the arrowhead.",
    },
  ],
  brain: [
    "medical science ai",
    "mind ai intelligence think",
    {
      default: "*:pop scale=1.1 | Pops.",
      beat: "*:beat scale=1.08 | Pulses twice, as if thinking hard.",
    },
  ],
  shield: [
    "account security development gaming",
    "security protection safe",
    {
      default: "*:pop scale=1.12 | Pops.",
      wiggle: "*:wiggle angle=8 | Rocks side to side.",
    },
  ],
  "refresh-ccw": [
    "arrows",
    "reload sync update retry",
    {
      default: "*:spin turns=-1 | Turns once round, anticlockwise.",
    },
  ],
  save: [
    "files",
    "floppy_disk store keep",
    {
      default: "2:nudge x=2 | Its shutter slides across.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  "eye-off": [
    "accessibility photography design security",
    "hide hidden invisible private",
    {
      default: "*:blink | Blinks.",
      strike: "3:trace | Draws its slash.",
    },
  ],
  "graduation-cap": [
    "buildings education",
    "school university learn study",
    {
      default: "*:nudge y=-2 rotate=-8 | Tosses up, tilting.",
      tassel: "1:swing angle=20 @t | The tassel swings.",
    },
  ],
  "layout-grid": [
    "design layout",
    "grid apps tiles collection",
    {
      default: "0-3:pop scale=0.85 stagger=0.06 | Its tiles press in, one after another.",
    },
  ],
  layers: [
    "design layout",
    "stack pages sheets",
    {
      default: "0:nudge y=-1.5; 2:nudge y=1.5 | Its layers spread apart and settle.",
      stack: "0-2:bounce y=-1.5 stagger=0.08 | Its layers hop, top to bottom.",
    },
  ],
  "chart-no-axes-combined": [
    "charts",
    "chart analytics statistics growth",
    {
      default:
        "4,5,0,1,2:rise stagger=0.06 @b; 3:trace delay=0.3 | Its bars grow, then the trend line draws in.",
    },
  ],
  "hand-coins": [
    "finance",
    "money savings payment",
    {
      default: "3,4:bounce y=-2 stagger=0.1 | The coins hop, one after the other.",
    },
  ],
  camera: [
    "photography devices communication",
    "photo picture lens capture",
    {
      default: "1:pop scale=1.25 | The lens zooms.",
      flash: "*:flash | Flashes.",
    },
  ],
  sun: ["accessibility weather sustainability", "light day brightness theme", null],
  landmark: [
    "finance navigation buildings",
    "bank museum government",
    {
      default: "1:bounce y=-1.5 | The roof lifts and settles.",
      build: "0,2,3,5:rise stagger=0.06 @b | Its columns rise, one after another.",
    },
  ],
  file: [
    "files",
    "document page",
    {
      default: "*:wiggle angle=6 | Rocks side to side.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  minus: [
    "math development text",
    "subtract remove less",
    {
      default: "*:pop scale=1.25 | Pops.",
      trace: "*:trace | Draws its line.",
    },
  ],
  rocket: [
    "gaming development",
    "launch deploy release boost",
    {
      default: "*:nudge x=2 y=-2 | Nudges up and away.",
      launch: "*:out x=6 y=-6 | Launches off and comes back from below.",
      shake: "*:shake x=0.8 y=0.8 duration=0.4 | Rumbles before take-off.",
    },
  ],
  "credit-card": [
    "account finance",
    "payment card bank purchase",
    {
      default: "*:flip | Flips over.",
      swipe: "*:nudge x=3 | Swipes across.",
    },
  ],
  "book-open": [
    "text development gaming education",
    "read book docs library",
    {
      default: "*:nudge y=-1.5 | Lifts a little.",
      flip: "*:flip | Flips over.",
    },
  ],
  wallet: [
    "account finance",
    "money payment purse budget",
    {
      default: "0:nudge y=-1.5 rotate=-6 | Its flap lifts open.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  flame: [
    "weather social gaming",
    "fire hot burn trending",
    {
      default: "*:squash amount=0.12 @b | Ducks and flares back up.",
      flicker: "*:wiggle angle=5 @b | Flickers in a draught.",
    },
  ],
  dot: [
    "shapes text",
    "point bullet period",
    {
      default: "*:pop scale=1.8 | Pops.",
      fade: "*:fade | Dims and comes back.",
    },
  ],
  package: [
    "files development logistics",
    "box delivery parcel shipping",
    {
      default: "*:bounce y=-2 | Hops and lands.",
      squash: "*:squash @b | Squashes and springs back up.",
    },
  ],
  store: [
    "buildings navigation shopping",
    "shop market storefront",
    {
      default: "1:squash amount=0.15 @t | The awning flutters.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  "briefcase-business": [
    "travel",
    "work job business career",
    {
      default: "*:swing angle=8 @t | Swings from its handle.",
    },
  ],
  truck: [
    "transportation logistics",
    "delivery shipping lorry",
    {
      default: "*:nudge x=2 | Rolls forward a little.",
      drive: "*:out x=7 | Drives off and comes back.",
    },
  ],
  circle: [
    "shapes",
    "shape round record",
    {
      default: "*:pop scale=0.85 | Presses in.",
    },
  ],
  wrench: [
    "account development tools",
    "tool spanner settings fix",
    {
      default: "*:swing angle=20 @18,6 | Turns, as if tightening a bolt.",
    },
  ],
  "circle-dollar-sign": [
    "finance",
    "money currency price payment",
    {
      default: "1,2:flip | The dollar sign flips over.",
      pop: "*:pop scale=1.15 | Pops.",
    },
  ],
  moon: ["accessibility weather", "dark night theme sleep", null],
  "check-check": [
    "notifications",
    "read done seen double_check",
    {
      default: "0,1:trace stagger=0.15 | Draws both ticks, one after the other.",
    },
  ],
  "clipboard-list": [
    "text",
    "tasks checklist todo",
    {
      default:
        "2,3:trace stagger=0.12; 4,5:pop scale=1.6 stagger=0.12 | Its items write in, one by one.",
      clip: "0:nudge y=-1 | The clip lifts.",
    },
  ],
  "message-square": [
    "social communication",
    "chat comment conversation bubble",
    {
      default: "*:wiggle angle=8 @bl | Wobbles on its tail.",
      pop: "*:pop scale=1.12 | Pops.",
    },
  ],
  "messages-square": [
    "social communication",
    "chat conversation thread",
    {
      default: "0:nudge x=-1 y=-1; 1:nudge x=1 y=1 | The two bubbles drift apart and back.",
    },
  ],
  "list-filter": [
    "text layout",
    "filter sort refine",
    {
      default: "0,1,2:pop scale=0.8 stagger=0.07 | Its lines press in, top to bottom.",
    },
  ],
  "share-2": [
    "social",
    "share network connect",
    {
      default: "1,0,2:pop scale=1.25 stagger=0.1 | Its nodes pop, one after another.",
    },
  ],
  "settings-2": [
    "account",
    "settings sliders controls",
    {
      default: "3:nudge x=4; 2:nudge x=-4 | Its knobs slide across their lines.",
    },
  ],
  trophy: [
    "sports gaming",
    "winner award prize achievement",
    {
      default: "*:bounce y=-2 | Hops and lands.",
      wiggle: "*:wiggle angle=8 @b | Rocks on its base.",
    },
  ],
  database: [
    "devices development",
    "storage data sql server",
    {
      default: "0:bounce y=-1.5 | The top disc lifts.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  ban: [
    "account",
    "block forbidden stop cancel",
    {
      default: "1:trace | Draws its slash.",
      shake: "*:shake | Shakes no.",
    },
  ],
  "notebook-pen": [
    "text education",
    "notes notepad journal write",
    {
      default: "5:wiggle angle=8 @bl | The pen scribbles from its tip.",
      rings: "1-4:nudge x=-1 stagger=0.05 | Its rings tug, one after another.",
    },
  ],
  target: [
    "gaming",
    "goal aim bullseye focus",
    {
      default: "2,1,0:pop scale=1.15 stagger=0.08 | Its rings pop, from the centre out.",
      hit: "*:shake x=1 duration=0.3 | Shudders, as if hit.",
    },
  ],
  flag: [
    "account social",
    "report milestone marker goal",
    {
      default: "*:wiggle angle=6 @bl | Waves on its pole.",
    },
  ],
  folder: [
    "files",
    "directory files",
    {
      default: "*:squash amount=0.1 @b | Squashes and springs back up.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  box: [
    "shapes gaming development math",
    "cube package container 3d",
    {
      default: "*:bounce y=-2 | Hops and lands.",
      flip: "*:flip | Flips over.",
    },
  ],
  megaphone: [
    "multimedia notifications communication",
    "announcement marketing loudspeaker",
    {
      default: "*:wiggle angle=8 @l | Rocks as it calls out.",
      shout: "*:pop scale=1.1 | Pops, as if shouting.",
    },
  ],
  "message-circle-more": [
    "social communication",
    "chat typing comment",
    {
      default: "1,2,3:bounce y=-1.5 stagger=0.1 | Its dots hop, as if someone is typing.",
    },
  ],
  "lock-keyhole": [
    "security",
    "secure password private padlock",
    {
      default: "2:shift y=-2.5 | The shackle lifts open.",
      shake: "*:shake | Rattles.",
    },
  ],
  "arrow-up": [
    "arrows",
    "up north top direction",
    {
      default: "*:nudge y=-2 | Nudges up.",
      out: "*:out y=-6 | Slides out the top and back in from the bottom.",
    },
  ],
  smartphone: [
    "devices",
    "phone mobile cellphone",
    {
      default: "*:wiggle angle=10 | Rocks side to side.",
      shake: "*:shake x=1 | Buzzes.",
    },
  ],
  "dollar-sign": [
    "finance",
    "money currency price usd",
    {
      default: "*:flip | Flips over.",
      bounce: "*:bounce y=-2 | Hops and lands.",
    },
  ],
  languages: [
    "text",
    "translate language i18n",
    {
      default: "0-3:pop scale=0.85; 4,5:pop scale=1.15 | One script shrinks as the other grows.",
    },
  ],
  tag: [
    "account shopping",
    "label price sale",
    {
      default: "*:swing angle=12 @7.5,7.5 | Swings on its hole.",
      pop: "*:pop scale=1.12 | Pops.",
    },
  ],
  cog: [
    "account",
    "settings gear preferences",
    {
      default: "*:shift rotate=45 | Turns an eighth of a turn.",
      spin: "*:spin | Spins round once.",
    },
  ],
  "circle-user": [
    "account",
    "person profile account avatar",
    {
      default: "1:bounce y=-1.5 | The head bobs up.",
      pop: "*:pop scale=1.12 | Pops.",
    },
  ],
  "arrow-down": [
    "arrows",
    "down south bottom direction",
    {
      default: "*:nudge y=2 | Nudges down.",
      out: "*:out y=6 | Slides out the bottom and back in from the top.",
    },
  ],
  "thumbs-up": [
    "social emoji",
    "like approve good vote",
    {
      default: "*:nudge rotate=-14 y=-1 @bl | Tilts up from the wrist.",
      pop: "*:pop scale=1.15 | Pops.",
    },
  ],
  map: [
    "navigation travel",
    "map location directions",
    {
      default: "*:wiggle angle=5 | Rocks side to side.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  headset: [
    "multimedia devices gaming communication",
    "support headphones call audio",
    {
      default: "*:bounce y=-1.5 | Hops and lands.",
      tilt: "*:nudge rotate=-10 | Tilts its head to one side.",
    },
  ],
  "undo-2": [
    "text arrows",
    "undo back revert",
    {
      default: "*:nudge x=-2 | Nudges back.",
      turn: "*:shift rotate=-20 | Turns back a little.",
    },
  ],
  "shopping-bag": [
    "shopping",
    "bag purchase store",
    {
      default: "*:bounce y=-2 | Hops and lands.",
      swing: "*:swing angle=10 @t | Swings from its top.",
    },
  ],
  "grip-vertical": [
    "layout",
    "drag handle reorder move",
    {
      default: "0-5:pop scale=1.5 stagger=0.04 | Its dots pop, one after another.",
      shake: "*:shake x=0 y=1 | Jiggles up and down.",
    },
  ],
  "user-plus": [
    "account",
    "add_user invite new member",
    {
      default: "2,3:shift rotate=90 | The plus turns a quarter turn.",
      pop: "2,3:pop scale=1.4 | The plus pops.",
    },
  ],
  "message-circle-question-mark": [
    "social communication",
    "help question support",
    {
      default: "1,2:wiggle angle=12 | The question mark rocks side to side.",
    },
  ],
  "receipt-text": [
    "finance shopping",
    "bill invoice receipt",
    {
      default: "1,2,0:trace stagger=0.1 | Prints its lines, one after another.",
    },
  ],
  paperclip: [
    "files mail",
    "attachment attach file",
    {
      default: "*:wiggle angle=10 | Wiggles.",
    },
  ],
  "calendar-clock": [
    "time",
    "schedule appointment date time",
    {
      default: "1:spin @17,17 | The clock hand turns once round.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  crown: [
    "gaming",
    "king premium winner pro",
    {
      default: "0:bounce y=-2 | The crown hops.",
      wiggle: "*:wiggle angle=8 @b | Rocks on its base.",
    },
  ],
  "send-horizontal": [
    "mail communication",
    "submit message send",
    {
      default: "*:nudge x=2 | Nudges forward.",
      fly: "*:out x=7 | Flies off and comes back.",
    },
  ],
  "scroll-text": [
    "gaming development text",
    "document log script",
    {
      default: "1,0:trace stagger=0.12 | Writes its lines, one after the other.",
      roll: "*:nudge y=-1.5 | Lifts a little.",
    },
  ],
  video: [
    "devices communication photography multimedia",
    "camera movie film record",
    {
      default: "0:nudge x=1.5 | Its lens nudges forward.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  "log-in": [
    "arrows account",
    "sign_in enter login",
    {
      default: "0,1:nudge x=2 | The arrow nudges into the door.",
      in: "0,1:out x=4 | The arrow goes in and comes back round.",
    },
  ],
  sparkle: [
    "shapes ai",
    "magic ai shine star",
    {
      default: "*:pop scale=1.25 | Pops.",
      spin: "*:spin | Spins round once.",
    },
  ],
  scale: [
    "science finance",
    "balance justice law weight",
    {
      default: "1,2,3:wiggle angle=8 @12,6 | The beam tips one way, then the other.",
    },
  ],
  workflow: [
    "development",
    "flow process automation",
    {
      default: "0:nudge x=-1 y=-1; 2:nudge x=1 y=1 | Its boxes drift apart and back.",
    },
  ],
  gift: [
    "gaming shopping",
    "present birthday reward",
    {
      default: "2,3:shift y=-2.5 | The lid lifts off.",
      shake: "*:wiggle angle=8 | Rattles, side to side.",
    },
  ],
  award: [
    "account sports gaming",
    "badge achievement prize medal",
    {
      default: "*:swing angle=10 @t | Swings.",
      pop: "1:pop scale=1.15 | The medal pops.",
    },
  ],
  "chevrons-up-down": [
    "arrows",
    "select sort expand",
    {
      default: "1:nudge y=-1.5; 0:nudge y=1.5 | The chevrons spread apart and back.",
    },
  ],
  "arrow-down-to-line": [
    "arrows files development",
    "download bottom save",
    {
      default: "0,1:nudge y=2 | The arrow nudges down to the line.",
    },
  ],
  "user-star": [
    "account",
    "favourite featured vip",
    {
      default: "0:spin | The star spins round.",
      pop: "0:pop scale=1.3 | The star pops.",
    },
  ],
  pin: [
    "navigation",
    "pin save fix keep",
    {
      default: "*:wiggle angle=12 @b | Rocks on its point.",
      drop: "*:bounce y=-2 | Lifts and pins back down.",
    },
  ],
  "shield-user": [
    "account security development",
    "account protection admin",
    {
      default: "1,2:bounce y=-1.5 | The person hops inside the shield.",
    },
  ],
  "move-left": [
    "arrows",
    "left back direction",
    {
      default: "*:nudge x=-2 | Nudges left.",
      out: "*:out x=-6 | Slides out to the left and back in from the right.",
    },
  ],
  mic: [
    "devices communication multimedia",
    "microphone record voice audio",
    {
      default: "*:wiggle angle=8 @b | Rocks on its stand.",
      pulse: "2:beat scale=1.1 | The capsule pulses, as if picking up sound.",
    },
  ],
  "rotate-cw": [
    "arrows design photography",
    "redo reload clockwise",
    {
      default: "*:spin | Turns once round, clockwise.",
      turn: "*:shift rotate=90 | Turns a quarter turn.",
    },
  ],
  palette: [
    "design photography",
    "colours colors theme paint",
    {
      default: "3,4,1,2:pop scale=1.6 stagger=0.07 | Its paint dots pop, one after another.",
      wiggle: "*:wiggle angle=8 | Rocks side to side.",
    },
  ],
  "book-open-text": [
    "text development education",
    "read docs guide manual",
    {
      default: "5,4,2,1:trace stagger=0.08 | Writes its lines, one after another.",
    },
  ],
  gauge: [
    "transportation science charts",
    "speed meter dashboard performance",
    {
      default: "0:shift rotate=40 @12,14 | The needle sweeps up and holds.",
      rev: "0:swing angle=50 @12,14 | The needle revs and settles.",
    },
  ],
  "audio-lines": [
    "multimedia communication",
    "sound audio equaliser voice",
    {
      default: "0-5:pop scale=0.5 stagger=0.08 duration=0.6 | Its bars bounce, like a level meter.",
    },
  ],
  "key-round": [
    "security account",
    "key password access",
    {
      default: "*:swing angle=20 @16.5,7.5 | Swings from its ring.",
      turn: "*:shift rotate=-30 @16.5,7.5 | Turns, as if unlocking.",
    },
  ],
  "map-pinned": [
    "navigation travel",
    "location map place",
    {
      default: "0,2:bounce y=-2 | The pin hops off the map.",
    },
  ],
  building: [
    "account buildings",
    "office company organisation",
    {
      default: "0-8:fade stagger=0.04 | Its windows light up, one after another.",
      pop: "*:pop scale=1.08 | Pops.",
    },
  ],
  network: [
    "development connectivity",
    "network nodes connections",
    {
      default: "2,1,0:pop scale=1.15 stagger=0.1 | Its nodes pop, from the top down.",
    },
  ],
  timer: [
    "time",
    "stopwatch countdown time",
    {
      default: "1:spin @12,14 | The hand sweeps once round.",
      press: "0:nudge y=1 | The button presses down.",
    },
  ],
  car: [
    "transportation",
    "vehicle drive travel",
    {
      default: "*:nudge x=2 | Rolls forward a little.",
      bump: "0,2:bounce y=-1 | The body bumps over a pothole.",
      drive: "*:out x=7 | Drives off and comes back.",
    },
  ],
  "heart-handshake": [
    "emoji social",
    "charity care support together",
    {
      default: "*:beat | Beats twice.",
    },
  ],
  "brain-circuit": [
    "science development ai",
    "ai machine_learning neural",
    {
      default: "8-11:pop scale=1.8 stagger=0.08 | Its nodes light up, one after another.",
    },
  ],
  banknote: [
    "finance",
    "money cash payment bill",
    {
      default: "*:wiggle angle=6 | Rocks side to side.",
      flip: "1:flip | The coin in the middle flips.",
    },
  ],
  blocks: [
    "development layout",
    "plugins integrations extensions",
    {
      default: "1:shift x=-1.5 y=1.5 | The loose block slides into place.",
    },
  ],
  leaf: [
    "nature sustainability",
    "nature eco plant green",
    {
      default: "*:swing angle=10 @bl | Sways on its stem.",
    },
  ],
  "id-card": [
    "security account",
    "identity badge card profile",
    {
      default: "1,2:trace stagger=0.1 | Writes its details in.",
      flip: "*:flip | Flips over.",
    },
  ],
  "user-round-plus": [
    "account",
    "add_user invite new member",
    {
      default: "2,3:shift rotate=90 | The plus turns a quarter turn.",
      pop: "2,3:pop scale=1.4 | The plus pops.",
    },
  ],
  share: [
    "social",
    "share export send",
    {
      default: "0,1:nudge y=-2 | The arrow nudges up out of the box.",
      out: "0,1:out y=-5 | The arrow flies up and comes back.",
    },
  ],
  square: [
    "shapes multimedia",
    "shape stop box",
    {
      default: "*:pop scale=0.85 | Presses in.",
    },
  ],
  "arrow-left-right": [
    "arrows",
    "swap transfer exchange",
    {
      default: "0,1:nudge x=-2; 2,3:nudge x=2 | The arrows nudge away from each other.",
    },
  ],
  coins: [
    "gaming finance",
    "money cash savings",
    {
      default: "3:bounce y=-2.5 | The top coin hops.",
      flip: "*:flip | Flips over.",
    },
  ],
  "list-checks": [
    "text",
    "tasks checklist todo done",
    {
      default: "4,3:trace stagger=0.15 | Ticks off both items, one after the other.",
    },
  ],
  hourglass: [
    "time gaming",
    "time wait loading",
    {
      default: "*:shift rotate=180 | Turns over.",
      flip: "*:flip axis=y | Flips upside down and back.",
    },
  ],
  "chart-line": [
    "charts",
    "chart analytics growth graph",
    {
      default: "1:trace | Draws its line.",
    },
  ],
  expand: [
    "arrows layout",
    "fullscreen maximise enlarge",
    {
      default:
        "0,2:nudge x=1.5 y=1.5; 1,3:nudge x=1.5 y=-1.5; 4,5:nudge x=-1.5 y=1.5; 6,7:nudge x=-1.5 y=-1.5 | Its corners push outward and back.",
    },
  ],
  boxes: [
    "shapes gaming development logistics",
    "packages stack inventory",
    {
      default: "8-11:bounce y=-2.5 | The top box hops.",
      stack:
        "0-3:bounce y=-1.5; 4-7:bounce y=-1.5 delay=0.1; 8-11:bounce y=-1.5 delay=0.2 | The boxes hop, one after another.",
    },
  ],
  "message-square-text": [
    "social communication",
    "chat message text comment",
    {
      default: "3,1,2:trace stagger=0.1 | Writes its lines, one after another.",
    },
  ],
  "pencil-line": [
    "text design tools",
    "edit write sign",
    {
      default: "1,2:wiggle angle=8 @3,21 | The pencil scribbles from its tip.",
      line: "0:trace | Draws the line underneath.",
    },
  ],
  "cloud-upload": [
    "arrows files",
    "upload backup deploy",
    {
      default: "0,2:nudge y=-2 | The arrow nudges up.",
      out: "0,2:out y=-5 | The arrow flies up and comes back.",
    },
  ],
  gem: [
    "gaming finance",
    "diamond premium jewel",
    {
      default: "*:pop scale=1.12 | Pops.",
      flip: "*:flip | Flips over.",
    },
  ],
  earth: [
    "navigation",
    "world globe planet international",
    {
      default: "*:wiggle angle=10 | Rocks side to side.",
      spin: "*:spin | Spins round once.",
    },
  ],
  "qr-code": [
    "development social",
    "qr scan barcode link",
    {
      default: "0-11:fade stagger=0.03 | Its squares flicker, one after another.",
    },
  ],
  cpu: [
    "devices",
    "processor chip computer",
    {
      default: "13:pop scale=1.2 | The core pops.",
      pins: "0-11:fade stagger=0.03 | Its pins flicker, one after another.",
    },
  ],
  "square-check": [
    "notifications",
    "checkbox done complete",
    {
      default: "1:trace | Draws the tick.",
    },
  ],
  "move-up-right": [
    "arrows cursors",
    "diagonal northeast",
    {
      default: "*:nudge x=2 y=-2 | Nudges up and to the right.",
    },
  ],
  "maximize-2": [
    "layout design arrows",
    "fullscreen expand enlarge",
    {
      default:
        "0,1:nudge x=1.5 y=-1.5; 2,3:nudge x=-1.5 y=1.5 | Its corners push outward and back.",
    },
  ],
  "bot-message-square": [
    "development social ai",
    "chatbot ai assistant",
    {
      default: "1,5:blink | Blinks.",
      antenna: "0:wiggle angle=18 @b | The antenna wobbles.",
    },
  ],
  "chart-column": [
    "charts",
    "chart bar analytics statistics",
    {
      default: "3,2,1:rise stagger=0.08 @b | Its bars grow, one after another.",
    },
  ],
  archive: [
    "files mail",
    "archive box storage",
    {
      default: "0:shift y=-2 | The lid lifts.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  quote: [
    "text",
    "quotation testimonial",
    {
      default: "1,0:bounce y=-1.5 stagger=0.1 | Its marks hop, one after the other.",
    },
  ],
  plane: [
    "transportation travel navigation",
    "flight travel airplane trip",
    {
      default: "*:nudge x=2 y=-2 | Nudges up and away.",
      fly: "*:out x=6 y=-6 | Flies off and comes back from below.",
    },
  ],
  "calendar-check": [
    "time",
    "date event done booked",
    {
      default: "4:trace | Ticks the day off.",
    },
  ],
  "arrow-down-up": [
    "arrows",
    "sort swap order",
    {
      default: "0,1:nudge y=2; 2,3:nudge y=-2 | The arrows slide past each other.",
    },
  ],
  "panel-left": [
    "layout",
    "sidebar panel layout",
    {
      default: "1:nudge x=2 | The divider slides across.",
    },
  ],
  "clipboard-check": [
    "text",
    "done tasks approved",
    {
      default: "2:trace | Draws the tick.",
    },
  ],
  "map-pin-house": [
    "navigation travel",
    "home address location",
    {
      default: "1,3:bounce y=-2 | The pin hops.",
    },
  ],
  "chart-pie": [
    "charts",
    "chart pie analytics share",
    {
      default: "0:shift x=1 y=-1 | The slice pulls out.",
    },
  ],
  "folder-open": [
    "files",
    "directory open browse",
    {
      default: "*:squash amount=0.1 @b | Squashes and springs back up.",
    },
  ],
  newspaper: [
    "multimedia communication",
    "news article press",
    {
      default: "3:pop scale=1.1; 1,0:trace stagger=0.1 | The picture pops and the lines write in.",
    },
  ],
  route: [
    "navigation logistics",
    "path journey directions",
    {
      default:
        "2:pop scale=1.4; 0:trace delay=0.1; 1:pop scale=1.4 delay=0.5 | One stop pops, the route draws in, then the other stop pops.",
    },
  ],
  "list-todo": [
    "text",
    "tasks todo checklist",
    {
      default: "3:trace | Ticks an item off.",
    },
  ],
  "clipboard-clock": [
    "text time",
    "history pending schedule",
    {
      default: "1:spin @17,17 | The clock hand turns once round.",
    },
  ],
  "circle-play": [
    "multimedia",
    "play video start",
    {
      default: "0:nudge x=1.5 | The triangle nudges forward.",
      pop: "*:pop scale=1.12 | Pops.",
    },
  ],
  "user-pen": [
    "account",
    "edit_profile edit user",
    {
      default: "1:wiggle angle=10 @14,21 | The pen scribbles from its tip.",
    },
  ],
  printer: [
    "devices",
    "print office paper",
    {
      default: "2:nudge y=2 | The page feeds out.",
      print: "2:out y=4 | Prints a page.",
    },
  ],
  "a-arrow-down": [
    "text design",
    "font_size smaller text",
    {
      default: "0,1:nudge y=2 | The arrow nudges down.",
    },
  ],
  ticket: [
    "account transportation",
    "ticket pass event voucher",
    {
      default: "*:wiggle angle=8 | Rocks side to side.",
      tear: "1,3,2:fade stagger=0.08 | Its perforations dim, one after another.",
    },
  ],
  "flask-conical": [
    "science gaming",
    "lab experiment chemistry test",
    {
      default: "*:wiggle angle=10 @b | Swirls on its base.",
      bubble: "1:nudge y=-1.5 | The liquid sloshes up.",
    },
  ],
  "file-down": [
    "files",
    "download export save",
    {
      default: "2,3:nudge y=2 | The arrow nudges down.",
    },
  ],
  "text-align-justify": [
    "text",
    "justify paragraph lines",
    {
      default: "0-2:trace stagger=0.1 | Writes its lines, one after another.",
    },
  ],
  "wand-sparkles": [
    "design gaming cursors photography ai",
    "magic ai generate",
    {
      default:
        "2,5:pop scale=1.6; 3,6:pop scale=1.6 delay=0.1; 4,7:pop scale=1.6 delay=0.2 | Sparkles pop around the wand.",
      wave: "*:wiggle angle=10 @2,22 | The wand waves.",
    },
  ],
  "chevrons-right": [
    "arrows",
    "next forward skip",
    {
      default: "0,1:nudge x=2 stagger=0.08 | The chevrons nudge right, one after the other.",
    },
  ],
  sprout: [
    "nature sustainability",
    "grow plant growth eco",
    {
      default: "0,1:rise @12,21 | Grows from the ground.",
      sway: "0,1:swing angle=8 @12,21 | Sways in the breeze.",
    },
  ],
  calculator: [
    "math devices education",
    "calculate maths budget",
    {
      default: "2-9:pop scale=1.8 stagger=0.04 | Its keys light up, one after another.",
    },
  ],
  compass: [
    "navigation travel",
    "direction explore north",
    {
      default: "1:swing angle=30 @12,12 | The needle swings and settles.",
      spin: "1:spin @12,12 | The needle spins round.",
    },
  ],
  pause: [
    "multimedia",
    "pause stop hold",
    {
      default: "1,0:pop scale=0.8 stagger=0.1 | Its bars press in, one after the other.",
    },
  ],
  "phone-call": [
    "connectivity devices communication",
    "call ringing contact",
    {
      default: "2:wiggle angle=12; 1,0:fade stagger=0.1 | Rings as its waves pulse out.",
    },
  ],
  "panel-left-close": [
    "layout",
    "collapse sidebar close",
    {
      default: "2:nudge x=-2 | The chevron nudges left.",
    },
  ],
  briefcase: [
    "travel",
    "work job business",
    {
      default: "*:swing angle=8 @t | Swings from its handle.",
    },
  ],
  "notepad-text": [
    "text education",
    "notes memo document",
    {
      default: "4,5,6:trace stagger=0.1 | Writes its lines, one after another.",
    },
  ],
  "pen-line": [
    "text design tools",
    "edit write sign",
    {
      default: "1:wiggle angle=8 @3,21 | The pen scribbles from its tip.",
      line: "0:trace | Draws the line underneath.",
    },
  ],
  "eye-closed": [
    "accessibility photography design security",
    "hidden hide password",
    {
      default: "3,4,0,2:nudge y=1 stagger=0.05 | Its lashes flutter.",
    },
  ],
  "shopping-basket": [
    "shopping",
    "basket groceries cart",
    {
      default: "*:bounce y=-2 | Hops and lands.",
    },
  ],
  "bell-ring": [
    "notifications",
    "notification ringing alarm alert",
    {
      default: "0,2:swing angle=14 @12,2; 1,3:flash | Rings, and its waves flash.",
    },
  ],
  "square-check-big": [
    "notifications",
    "checkbox done complete",
    {
      default: "1:trace | Draws the tick.",
    },
  ],
  receipt: [
    "finance shopping",
    "bill invoice payment",
    {
      default: "0,1:flip | The dollar sign flips over.",
    },
  ],
  hand: [
    "cursors accessibility",
    "wave hello stop grab",
    {
      default: "*:wiggle angle=12 @b | Waves.",
    },
  ],
  pen: [
    "text design tools",
    "edit write sign",
    {
      default: "*:wiggle angle=8 @3,21 | Scribbles from its tip.",
    },
  ],
  code: [
    "text development",
    "code programming developer",
    {
      default: "1:nudge x=-1.5; 0:nudge x=1.5 | Its brackets spread apart and back.",
    },
  ],
  "code-xml": [
    "text development",
    "code html programming",
    {
      default: "1:nudge x=-1.5; 0:nudge x=1.5 | Its brackets spread apart and back.",
      slash: "2:wiggle angle=12 | The slash rocks side to side.",
    },
  ],
  "arrow-up-down": [
    "arrows",
    "sort order swap",
    {
      default: "2,3:nudge y=-2; 0,1:nudge y=2 | The arrows slide past each other.",
    },
  ],
  utensils: [
    "food-beverage travel navigation",
    "restaurant food dining",
    {
      default:
        "0,1:nudge rotate=-12 @b; 2:nudge rotate=12 @b | The fork and knife tip apart and back.",
    },
  ],
  monitor: [
    "devices",
    "screen display computer desktop",
    {
      default: "*:bounce y=-1.5 | Hops and lands.",
    },
  ],
  delete: [
    "text arrows",
    "backspace remove erase",
    {
      default: "*:nudge x=-2 | Nudges back.",
      clear: "1,2:trace stagger=0.1 | Draws the cross.",
    },
  ],
  "user-cog": [
    "account",
    "user settings preferences admin",
    {
      default: "1-9:spin @18,15 | The cog turns once round.",
    },
  ],
  "brush-cleaning": [
    "home tools design",
    "clean sweep brush",
    {
      default: "*:shake x=1.5 | Scrubs side to side.",
    },
  ],
  "banknote-arrow-down": [
    "finance",
    "withdraw money payout",
    {
      default: "1,3:nudge y=1.5 | The arrow nudges down.",
    },
  ],
  logs: [
    "text development",
    "logs history lines",
    {
      default: "6,7,8:trace stagger=0.08 | Writes its lines, one after another.",
    },
  ],
  bug: [
    "development animals",
    "bug issue error debug",
    {
      default: "*:wiggle angle=6 | Wriggles.",
      shake: "*:shake | Scuttles side to side.",
    },
  ],
  "arrow-right-left": [
    "arrows",
    "swap transfer exchange",
    {
      default: "0,1:nudge x=2; 2,3:nudge x=-2 | The arrows nudge away from each other.",
    },
  ],
  "banknote-arrow-up": [
    "finance",
    "deposit money income",
    {
      default: "2,3:nudge y=-1.5 | The arrow nudges up.",
    },
  ],
  "volume-2": [
    "communication multimedia",
    "sound speaker audio loud",
    {
      default: "1,2:fade stagger=0.12 | Its sound waves pulse outward.",
      pop: "0:pop scale=1.12 | The speaker pops.",
    },
  ],
  server: [
    "development devices",
    "server hosting storage",
    {
      default: "2,3:flash stagger=0.15 | Its lights blink, one after the other.",
    },
  ],
  "library-big": [
    "text multimedia education",
    "books library reading",
    {
      default: "2:nudge rotate=6 @bl | The leaning book tips.",
    },
  ],
  book: [
    "text development gaming education",
    "book read guide",
    {
      default: "*:wiggle angle=6 | Rocks side to side.",
    },
  ],
  wifi: [
    "connectivity devices",
    "wireless internet signal",
    {
      default: "0,3,2,1:fade stagger=0.1 | Its signal pulses outward.",
    },
  ],
  "file-up": [
    "files",
    "upload import",
    {
      default: "2,3:nudge y=-2 | The arrow nudges up.",
    },
  ],
  "file-spreadsheet": [
    "files",
    "spreadsheet table csv excel",
    {
      default: "2,3,4,5:pop scale=1.4 stagger=0.06 | Its cells pop, one after another.",
    },
  ],
  "party-popper": [
    "emoji",
    "celebration party congratulations",
    {
      default:
        "0-6:pop scale=1.6 stagger=0.04; 7-9:nudge rotate=-8 @bl | Confetti bursts as the popper kicks.",
    },
  ],
  "user-check": [
    "account",
    "verified user approved",
    {
      default: "0:trace | Draws the tick.",
    },
  ],
  "fingerprint-pattern": [
    "account security",
    "biometric touch_id identity",
    {
      default: "0-8:trace stagger=0.05 | Traces its ridges.",
    },
  ],
  "mouse-pointer-2": [
    "cursors",
    "cursor pointer click select",
    {
      default: "*:nudge x=1.5 y=1.5 | Nudges in to point.",
      click: "*:pop scale=0.85 | Clicks.",
    },
  ],
  bolt: [
    "tools home",
    "nut bolt hardware settings",
    {
      default: "*:shift rotate=60 | Turns a sixth of a turn, like a nut.",
    },
  ],
  "file-user": [
    "files account",
    "profile resume cv",
    {
      default: "3,2:bounce y=-1.5 | The person hops.",
    },
  ],
  repeat: [
    "arrows multimedia",
    "loop repeat cycle",
    {
      default: "0,1:nudge x=1.5; 2,3:nudge x=-1.5 | Its arrows nudge round the loop.",
      spin: "*:spin | Spins round once.",
    },
  ],
  "badge-dollar-sign": [
    "shopping finance",
    "discount sale price",
    {
      default: "1,2:flip | The dollar sign flips over.",
    },
  ],
  "mouse-pointer-click": [
    "cursors",
    "click select tap",
    {
      default: "4:pop scale=0.85; 0-3:fade stagger=0.05 | Clicks, and its rays flicker.",
    },
  ],
  waypoints: [
    "security navigation development",
    "network nodes route",
    {
      default: "4,5,3,6:pop scale=1.3 stagger=0.08 | Its stops pop, one after another.",
    },
  ],
  "heart-pulse": [
    "medical",
    "health heartbeat medical",
    {
      default: "0:beat; 1:trace | Beats as its pulse line draws.",
    },
  ],
  "monitor-cog": [
    "devices",
    "system settings computer",
    {
      default: "1-8,11:spin @18,6 | The cog turns once round.",
    },
  ],
  "sun-moon": [
    "accessibility",
    "theme light dark auto",
    {
      default: "1:wiggle angle=10; 0,3,4:fade stagger=0.08 | The moon rocks as the sun's rays dim.",
    },
  ],
  stethoscope: [
    "science medical",
    "doctor health medical",
    {
      default: "*:swing angle=8 @8,2 | Swings from its earpieces.",
    },
  ],
  "circle-arrow-right": [
    "arrows",
    "next forward go",
    {
      default: "1,2:nudge x=2 | The arrow nudges right.",
    },
  ],
  feather: [
    "nature animals text",
    "write quill light",
    {
      default: "*:nudge y=-1.5 rotate=6 | Floats up and drifts.",
    },
  ],
  factory: [
    "buildings navigation",
    "industry manufacturing plant",
    {
      default: "0,3,1:flash stagger=0.1 | Its windows flicker, one after another.",
    },
  ],
  "user-round-pen": [
    "account",
    "edit_profile edit user",
    {
      default: "1:wiggle angle=10 @14,21 | The pen scribbles from its tip.",
    },
  ],
  "file-check": [
    "files",
    "approved done document",
    {
      default: "2:trace | Draws the tick.",
    },
  ],
  images: [
    "photography text multimedia files",
    "gallery photos album",
    {
      default: "3,0,2:nudge x=1 y=-1; 1:nudge x=-1 y=1 | The photos shuffle apart and back.",
    },
  ],
  "book-text": [
    "text gaming",
    "book read docs",
    {
      default: "2,1:trace stagger=0.1 | Writes its lines, one after the other.",
    },
  ],
  astroid: [
    "shapes math",
    "star sparkle shape",
    {
      default: "*:pop scale=1.2 | Pops.",
      turn: "*:shift rotate=90 | Turns a quarter turn.",
    },
  ],
  "hat-glasses": [
    "social account security",
    "incognito anonymous private",
    {
      default: "1,2:nudge y=-1.5 | Tips its hat.",
    },
  ],
  coffee: [
    "food-beverage",
    "coffee cup drink break",
    {
      default: "3,0,1:out y=-2 stagger=0.1 | Steam rises from the cup.",
    },
  ],
  files: [
    "files",
    "documents copy multiple",
    {
      default: "0,1:nudge x=1 y=-1; 2:nudge x=-1 y=1 | The pages shuffle apart and back.",
    },
  ],
  swords: [
    "gaming",
    "battle fight duel",
    {
      default: "*:shake x=1 | Clashes.",
    },
  ],
  "indian-rupee": [
    "finance",
    "money currency inr",
    {
      default: "*:flip | Flips over.",
    },
  ],
  "message-square-more": [
    "social communication",
    "chat typing comment",
    {
      default: "3,1,2:bounce y=-1.5 stagger=0.1 | Its dots hop, as if someone is typing.",
    },
  ],
  "square-plus": [
    "math development text",
    "add new create",
    {
      default: "1,2:shift rotate=90 | The plus turns a quarter turn.",
    },
  ],
  key: [
    "security account",
    "key password access",
    {
      default: "*:wiggle angle=12 | Jiggles, as if in a lock.",
    },
  ],
  "file-pen-line": [
    "files",
    "edit document write",
    {
      default: "0:wiggle angle=10 @13,18 | The pen scribbles from its tip.",
    },
  ],
  "layout-list": [
    "design layout text",
    "list layout rows",
    {
      default: "2,3,4,5:nudge x=2 stagger=0.06 | Its lines slide right, one after another.",
    },
  ],
  power: [
    "devices",
    "power on off switch",
    {
      default: "*:pop scale=0.85 | Presses in.",
      flick: "0:nudge y=-2 | The switch flicks up.",
    },
  ],
  "clock-fading": [
    "time",
    "history time recent",
    {
      default: "1:spin @12,12; 2-5:fade stagger=0.08 | The hands turn as the fading marks dim.",
    },
  ],
  "book-open-check": [
    "text development gaming education",
    "read done learned",
    {
      default: "1:trace | Draws the tick.",
    },
  ],
  cable: [
    "connectivity devices multimedia",
    "cable wire connector",
    {
      default: "*:shake x=0.8 y=0.8 | Jiggles.",
    },
  ],
  warehouse: [
    "buildings navigation logistics",
    "storage depot inventory",
    {
      default: "2,3:fade stagger=0.1 | Its shutter flickers.",
      bounce: "*:bounce y=-1.5 | Hops and lands.",
    },
  ],
  inbox: [
    "mail",
    "email inbox messages",
    {
      default: "0:nudge y=1.5 | The tray dips, as if something landed.",
    },
  ],
  dumbbell: [
    "navigation sports",
    "gym workout fitness",
    {
      default: "*:bounce y=-2 | Lifts and drops.",
      wiggle: "*:wiggle angle=12 | Rocks side to side.",
    },
  ],
  goal: [
    "gaming",
    "goal target objective",
    {
      default: "0:wiggle angle=10 @12,13 | The flag waves.",
    },
  ],
  component: [
    "design development",
    "component module element",
    {
      default: "3,0,2,1:pop scale=1.25 stagger=0.07 | Its pieces pop, round the square.",
    },
  ],
  "scan-eye": [
    "photography security account",
    "scan look face_id",
    {
      default: "5,4:blink | Blinks.",
      look: "4:nudge x=2 | Glances to the side.",
    },
  ],
  grip: [
    "layout",
    "drag handle move",
    {
      default: "0-8:pop scale=1.5 stagger=0.03 | Its dots pop, one after another.",
    },
  ],
  "user-round-check": [
    "account",
    "verified user approved",
    {
      default: "2:trace | Draws the tick.",
    },
  ],
  apple: [
    "food-beverage",
    "fruit food healthy",
    {
      default: "0:swing angle=15 @b | The stalk sways.",
      bounce: "*:bounce y=-2 | Hops and lands.",
    },
  ],
  cloud: [
    "weather",
    "cloud weather storage",
    {
      default: "*:nudge x=2 duration=1 | Drifts across.",
    },
  ],
  "grid-2x2": [
    "text layout design",
    "grid table blocks",
    {
      default: "*:pop scale=0.9 | Presses in.",
    },
  ],
  radio: [
    "devices multimedia connectivity",
    "broadcast live signal",
    {
      default:
        "4:pop scale=1.3; 0,3:fade; 1,2:fade delay=0.12 | Broadcasts, its waves pulsing out.",
    },
  ],
  "book-user": [
    "account communication social",
    "contacts address_book",
    {
      default: "2,0:bounce y=-1 | The person hops.",
    },
  ],
  "piggy-bank": [
    "finance",
    "savings money budget",
    {
      default: "*:wiggle angle=6 | Rocks side to side.",
      bounce: "*:bounce y=-2 | Hops and lands.",
    },
  ],
  "car-front": [
    "transportation",
    "car vehicle drive",
    {
      default: "*:bounce y=-1 | Bounces on its wheels.",
      lights: "1,2:flash | Flashes its headlights.",
    },
  ],
  hospital: [
    "medical buildings navigation",
    "hospital clinic healthcare",
    {
      default: "0,2:pop scale=1.3 | The cross pops.",
    },
  ],
  percent: [
    "math development finance shopping",
    "discount sale percentage",
    {
      default: "1:nudge x=-1 y=-1; 2:nudge x=1 y=1 | Its circles spread apart and back.",
    },
  ],
  "package-open": [
    "files development logistics",
    "unbox open package",
    {
      default: "1,3:nudge y=-1.5 | The flaps lift.",
    },
  ],
  maximize: [
    "layout design",
    "fullscreen expand",
    {
      default:
        "0:nudge x=-1.5 y=-1.5; 1:nudge x=1.5 y=-1.5; 2:nudge x=-1.5 y=1.5; 3:nudge x=1.5 y=1.5 | Its corners push outward and back.",
    },
  ],
  "bell-dot": [
    "account notifications",
    "notification unread badge",
    {
      default: "0,1:swing angle=14 @12,2; 2:pop scale=1.3 | Rings, and its dot pops.",
    },
  ],
  "panel-right-close": [
    "layout",
    "collapse panel close",
    {
      default: "2:nudge x=2 | The chevron nudges right.",
    },
  ],
  "sticky-note": [
    "text social",
    "note memo reminder",
    {
      default: "*:wiggle angle=6 | Flutters.",
    },
  ],
  "panel-right": [
    "layout",
    "panel sidebar layout",
    {
      default: "1:nudge x=-2 | The divider slides across.",
    },
  ],
  school: [
    "buildings navigation education",
    "school education building",
    {
      default: "5:pop scale=1.3 | The clock pops.",
      bounce: "*:bounce y=-1.5 | Hops and lands.",
    },
  ],
  "image-plus": [
    "photography multimedia files",
    "add_image upload photo",
    {
      default: "0,1:shift rotate=90 | The plus turns a quarter turn.",
    },
  ],
  "at-sign": [
    "text account mail",
    "mention email at",
    {
      default: "*:wiggle angle=10 | Rocks side to side.",
      spin: "*:spin | Spins round once.",
    },
  ],
  crosshair: [
    "photography",
    "aim target focus",
    {
      default: "*:pop scale=0.85 | Closes in on its target.",
      turn: "*:shift rotate=90 | Turns a quarter turn.",
    },
  ],
  "book-check": [
    "text development gaming education",
    "read done",
    {
      default: "1:trace | Draws the tick.",
    },
  ],
  siren: [
    "medical notifications",
    "alarm emergency alert",
    {
      default: "2-6:flash | Its light flashes.",
      wiggle: "*:wiggle angle=6 @b | Rocks on its base.",
    },
  ],
  "paw-print": [
    "animals",
    "pet animal dog cat",
    {
      default: "0,1,2:pop scale=1.3 stagger=0.08 | Its toes pop, one after another.",
    },
  ],
  library: [
    "text multimedia education",
    "books library reading",
    {
      default: "3,2,1,0:bounce y=-1.5 stagger=0.06 | The books hop, one after another.",
    },
  ],
  footprints: [
    "navigation",
    "steps walking trail",
    {
      default:
        "0,3:nudge y=-1.5; 1,2:nudge y=-1.5 delay=0.2 | Steps forward, one foot then the other.",
    },
  ],
  "scan-search": [
    "photography multimedia accessibility",
    "scan search lens",
    {
      default: "4,5:wiggle angle=12 @12,12 | The magnifier looks around.",
    },
  ],
  "corner-down-right": [
    "arrows text development",
    "reply indent",
    {
      default: "*:nudge x=2 | Nudges right.",
    },
  ],
  "chart-spline": [
    "charts",
    "chart curve trend",
    {
      default: "1:trace | Draws its curve.",
    },
  ],
  shirt: [
    "shopping",
    "clothes t-shirt fashion",
    {
      default: "*:wiggle angle=6 @t | Sways on its hanger.",
    },
  ],
  hammer: [
    "tools home",
    "build tool construction",
    {
      default: "*:swing angle=18 @3,21 | Hammers.",
    },
  ],
  "user-round-cog": [
    "account",
    "user settings preferences",
    {
      default: "0-5,7,8,10:spin @18,18 | The cog turns once round.",
    },
  ],
  "badge-info": [
    "letters-digits account accessibility social",
    "info badge about",
    {
      default: "2:bounce y=-2; 1:trace | The dot hops as the stem draws in.",
    },
  ],
  contact: [
    "account communication social",
    "contact person card",
    {
      default: "3,1:bounce y=-1 | The person hops.",
    },
  ],
  clapperboard: [
    "multimedia",
    "film movie action cut",
    {
      default: "1,0,3:nudge rotate=-12 @3,11 | The clapper snaps shut.",
    },
  ],
  "circle-dot": [
    "shapes development",
    "radio selected record",
    {
      default: "0:pop scale=2 | The dot pops.",
    },
  ],
  puzzle: [
    "development gaming",
    "extension plugin piece",
    {
      default: "*:wiggle angle=8 | Rocks side to side.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  "alarm-clock": [
    "devices notifications time",
    "alarm wake reminder",
    {
      default: "*:shake x=1 duration=0.4 | Rings, rattling side to side.",
      hands: "1:spin @12,13 | The hands turn once round.",
    },
  ],
  "panel-left-open": [
    "layout",
    "expand sidebar open",
    {
      default: "2:nudge x=2 | The chevron nudges right.",
    },
  ],
  "door-open": [
    "home travel security",
    "exit enter door",
    {
      default: "3,2:flip @10,12 | The door swings shut and open again.",
    },
  ],
  table: [
    "text files",
    "table spreadsheet grid",
    {
      default: "2,3,0:trace stagger=0.1 | Draws its rows and column.",
    },
  ],
  eraser: [
    "text design education",
    "erase clear remove",
    {
      default: "*:shake x=1.5 | Rubs side to side.",
    },
  ],
  "gamepad-2": [
    "gaming devices",
    "game controller play",
    {
      default: "*:wiggle angle=8 | Rocks side to side.",
      press: "2,3:pop scale=2 stagger=0.1 | Its buttons press, one after the other.",
    },
  ],
  hash: [
    "text social",
    "hashtag number channel",
    {
      default: "*:wiggle angle=10 | Rocks side to side.",
    },
  ],
  "wallet-cards": [
    "account finance",
    "wallet cards payment",
    {
      default: "1:nudge y=-1.5; 0:nudge y=-1 delay=0.08 | The cards peek out.",
    },
  ],
  "clock-4": [
    "time",
    "time clock hour",
    {
      default: "1:spin @12,12 | The hands turn once round.",
    },
  ],
  "panel-right-open": [
    "layout",
    "expand panel open",
    {
      default: "2:nudge x=-2 | The chevron nudges left.",
    },
  ],
  "file-plus-corner": [
    "files",
    "new_file add document",
    {
      default: "2,3:shift rotate=90 | The plus turns a quarter turn.",
    },
  ],
  van: [
    "transportation logistics",
    "delivery van vehicle",
    {
      default: "*:nudge x=2 | Rolls forward a little.",
      drive: "*:out x=7 | Drives off and comes back.",
    },
  ],
  "circle-minus": [
    "math",
    "remove subtract",
    {
      default: "1:pop scale=1.3 | The minus pops.",
    },
  ],
  "search-check": [
    "text",
    "found search verified",
    {
      default: "0:trace | Draws the tick.",
      look: "*:wiggle angle=10 @11,11 | Looks around.",
    },
  ],
  "notebook-text": [
    "text",
    "notes notebook journal",
    {
      default: "5,6,7:trace stagger=0.1 | Writes its lines, one after another.",
    },
  ],
  "rotate-ccw-clock": [
    "arrows time",
    "history undo time",
    {
      default: "*:spin turns=-1 | Turns once round, anticlockwise.",
    },
  ],
  scan: [
    "devices shopping security photography",
    "scan focus frame",
    {
      default:
        "0:nudge x=-1 y=-1; 1:nudge x=1 y=-1; 3:nudge x=-1 y=1; 2:nudge x=1 y=1 | Its corners push outward and back.",
    },
  ],
  "circle-star": [
    "sports gaming",
    "favourite featured rating",
    {
      default: "1:spin | The star spins round.",
    },
  ],
  laptop: [
    "devices",
    "computer laptop work",
    {
      default: "*:bounce y=-1 | Hops and lands.",
    },
  ],
  "pencil-ruler": [
    "tools design layout education",
    "design tools draft",
    {
      default: "4,5:wiggle angle=8 | The pencil scribbles.",
    },
  ],
  "move-up": [
    "arrows",
    "up north direction",
    {
      default: "*:nudge y=-2 | Nudges up.",
    },
  ],
  "calendar-range": [
    "time",
    "date range period",
    {
      default: "6,4,5,7:trace stagger=0.08 | Marks out the range of days.",
    },
  ],
  "trending-down": [
    "charts arrows",
    "decrease decline chart",
    {
      default: "*:nudge x=1.5 y=1.5 | Nudges down and to the right.",
      trace: "1:trace; 0:trace delay=0.4 | Draws its line, then the arrowhead.",
    },
  ],
  shapes: [
    "shapes gaming",
    "shapes geometry",
    {
      default: "0,2,1:pop scale=1.2 stagger=0.08 | Its shapes pop, one after another.",
      spin: "0,1,2:spin stagger=0.1 | Its shapes spin round, one after another.",
    },
  ],
  "chevrons-left": [
    "arrows",
    "back previous rewind",
    {
      default: "0,1:nudge x=-2 stagger=0.08 | The chevrons nudge left, one after the other.",
    },
  ],
  asterisk: [
    "text math development",
    "required star footnote",
    {
      default: "*:shift rotate=60 | Turns a sixth of a turn.",
      spin: "*:spin | Spins round once.",
    },
  ],
  "id-card-lanyard": [
    "security account",
    "badge pass identity",
    {
      default: "*:swing angle=10 @12,2 | Swings from its lanyard.",
    },
  ],
  "badge-percent": [
    "finance shopping math",
    "discount sale offer",
    {
      default: "1,2,3:wiggle angle=12 | The percent sign rocks side to side.",
    },
  ],
  "locate-fixed": [
    "navigation",
    "location gps current",
    {
      default: "5:pop scale=1.3 | The centre pops.",
    },
  ],
  view: [
    "design photography",
    "view preview eye",
    {
      default: "3,2:blink | Blinks.",
    },
  ],
  "text-align-start": [
    "text",
    "align left paragraph",
    {
      default: "0-2:nudge x=2 stagger=0.06 | Its lines slide right, one after another.",
    },
  ],
  presentation: [
    "multimedia communication design education",
    "slides whiteboard meeting",
    {
      default: "*:bounce y=-1 | Hops and lands.",
    },
  ],
  "columns-3-cog": [
    "layout design",
    "columns settings table",
    {
      default: "1,3,4,5,6,7,8,9,11:spin @18,18 | The cog turns once round.",
    },
  ],
  "lock-open": [
    "security",
    "unlocked open access",
    {
      default: "1:nudge y=1.5 | The shackle dips, as if about to close.",
      shake: "*:shake | Rattles.",
    },
  ],
  "list-check": [
    "text",
    "tasks done checklist",
    {
      default: "3:trace | Ticks the list off.",
    },
  ],
  "badge-question-mark": [
    "accessibility social",
    "help question support",
    {
      default: "1,2:wiggle angle=12 | The question mark rocks side to side.",
    },
  ],
  type: [
    "letters-digits text",
    "text font typography",
    {
      default: "*:pop scale=1.15 | Pops.",
    },
  ],
  "minimize-2": [
    "layout design arrows",
    "collapse exit_fullscreen shrink",
    {
      default: "0,1:nudge x=-1 y=1; 2,3:nudge x=1 y=-1 | Its corners pull inward and back.",
    },
  ],
  "land-plot": [
    "math navigation",
    "land area property",
    {
      default: "0:wiggle angle=10 @12,12 | The flag waves.",
    },
  ],
  "monitor-smartphone": [
    "devices",
    "responsive devices screens",
    {
      default: "3:nudge y=-1.5 | The phone lifts.",
    },
  ],
  "arrow-big-left": [
    "arrows gaming",
    "back left",
    {
      default: "*:nudge x=-2 | Nudges left.",
    },
  ],
  infinity: [
    "multimedia math",
    "infinite loop forever",
    {
      default: "*:trace duration=1 | Traces its loop.",
      pop: "*:pop scale=1.1 | Pops.",
    },
  ],
  "user-key": [
    "account security",
    "access credentials login",
    {
      default: "0,1,4:swing angle=15 @20,19 | The key swings.",
    },
  ],
  "chart-no-axes-column": [
    "charts",
    "chart bar statistics",
    {
      default: "0,1,2:rise stagger=0.08 @b | Its bars grow, one after another.",
    },
  ],
  "panels-top-left": [
    "layout design development",
    "layout panels dashboard",
    {
      default: "1:nudge y=1; 2:nudge x=1 | Its dividers slide across.",
    },
  ],
  form: [
    "development",
    "form inputs fields",
    {
      default: "1,3,0,2:trace stagger=0.08 | Its fields draw in, one after another.",
    },
  ],
  handbag: [
    "shopping travel",
    "bag fashion purse",
    {
      default: "*:swing angle=10 @t | Swings from its handle.",
    },
  ],
  navigation: [
    "navigation",
    "navigate direction gps",
    {
      default: "*:nudge x=1.5 y=-1.5 | Nudges forward.",
      spin: "*:spin | Spins round once.",
    },
  ],
  "circle-dashed": [
    "shapes development",
    "pending progress loading",
    {
      default: "*:spin | Spins round once.",
    },
  ],
  "git-branch": [
    "development",
    "branch git version_control",
    {
      default: "0:trace; 1,2:pop scale=1.3 stagger=0.15 | The branch draws in, then its ends pop.",
    },
  ],
  droplet: [
    "weather",
    "water drop liquid",
    {
      default: "*:squash amount=0.15 @b | Splashes and springs back up.",
      bounce: "*:bounce y=-2 | Hops and lands.",
    },
  ],
  "user-lock": [
    "account security",
    "private account locked",
    {
      default: "0:shift y=-1.5 | The shackle lifts open.",
    },
  ],
  "app-window": [
    "layout development",
    "window app browser",
    {
      default: "1,2:pop scale=1.5 stagger=0.1 | Its buttons pop, one after the other.",
    },
  ],
  "list-ordered": [
    "text",
    "numbered list order",
    {
      default: "0,1,2:nudge x=2 stagger=0.06 | Its lines slide right, one after another.",
    },
  ],
  tags: [
    "account shopping",
    "labels tags categories",
    {
      default: "1,2:swing angle=10 @7,7 | The front tag swings on its hole.",
    },
  ],
  "calendar-sync": [
    "time arrows",
    "recurring sync schedule",
    {
      default: "0,1,3,4:spin @16,16 | The arrows turn once round.",
    },
  ],
  medal: [
    "sports gaming",
    "medal winner award",
    {
      default: "*:swing angle=10 @12,2 | Swings from its ribbon.",
    },
  ],
  "zoom-in": [
    "accessibility layout design photography",
    "zoom magnify enlarge",
    {
      default: "0,2,3:pop scale=1.15 | The lens zooms in.",
      turn: "2,3:shift rotate=90 | The plus turns a quarter turn.",
    },
  ],
  "file-search-corner": [
    "files",
    "find document search",
    {
      default: "2,3:wiggle angle=12 @16,17 | The magnifier looks around.",
    },
  ],
  "layers-plus": [
    "design layout",
    "add layer new",
    {
      default: "1,2:shift rotate=90 | The plus turns a quarter turn.",
    },
  ],
  "calendar-1": [
    "time",
    "date day today",
    {
      default: "0:bounce y=-1.5 | The one hops.",
    },
  ],
  locate: [
    "navigation",
    "location gps find",
    {
      default: "0,1,2,3:pop scale=1.4 | Its marks push outward.",
    },
  ],
  unplug: [
    "devices development connectivity",
    "disconnect offline plug",
    {
      default: "0,5:nudge x=1 y=-1; 1-4:nudge x=-1 y=1 | Pulls apart and plugs back in.",
    },
  ],
  "circle-ellipsis": [
    "layout development",
    "more options menu",
    {
      default: "3,2,1:bounce y=-1.5 stagger=0.1 | Its dots hop, left to right.",
    },
  ],
  "table-of-contents": [
    "text",
    "contents index outline",
    {
      default: "0,1,2:nudge x=1.5 stagger=0.06 | Its lines slide right, one after another.",
    },
  ],
  pointer: [
    "cursors",
    "pointer hand click",
    {
      default: "*:pop scale=0.88 | Taps.",
    },
  ],
  "trash-2": ["files mail", "delete remove bin discard", null],
  // Not among the most popular, but used for the components in Eira's docs.
  "app-window-mac": [
    "layout design",
    "window browser mac app",
    { default: "1-3:bounce y=-1.5 stagger=0.08 | Its buttons hop, left to right." },
  ],
  binary: [
    "text development",
    "code digits numbers data",
    { default: "0,2,4:nudge y=-1.5; 1,3,5:nudge y=1.5 | Its digits trade places and come back." },
  ],
  bold: ["text", "strong format type", { default: "*:trace | Writes the letter in one stroke." }],
  "chart-bar-decreasing": [
    "charts",
    "ranking statistics analytics",
    { default: "3,1,2:trace stagger=0.12 | Its bars grow in turn, longest first." },
  ],
  "chart-bar-stacked": [
    "charts",
    "segments statistics breakdown",
    {
      default:
        "4,1:nudge x=1.5; 3,0:nudge x=1.5 delay=0.1 | Its bars slide out, one after the other.",
    },
  ],
  "chevrons-down-up": [
    "arrows",
    "collapse fold close",
    { default: "0:nudge y=-1.2; 1:nudge y=1.2 | The chevrons close in on each other." },
  ],
  "circle-gauge": [
    "charts transportation",
    "speed dashboard meter",
    { default: "2:swing angle=20 @12,12 | The needle swings and settles." },
  ],
  "columns-3": [
    "layout design",
    "columns grid resize",
    { default: "1:nudge x=-1.5; 2:nudge x=1.5 | The middle column widens." },
  ],
  command: [
    "development text",
    "cmd key shortcut",
    { default: "*:trace duration=0.9 | Draws its loop in one stroke." },
  ],
  crop: [
    "photography design",
    "trim frame cut",
    {
      default:
        "0:nudge x=1.5 y=-1.5; 1:nudge x=-1.5 y=1.5 | The two corners pull apart and close again.",
    },
  ],
  "disc-3": ["multimedia", "record vinyl dj music", { default: "*:spin | Spins round once." }],
  drum: [
    "multimedia",
    "percussion beat music",
    { default: "0:wiggle angle=10 @tl; 1:wiggle angle=-10 @tr | The sticks beat the drum." },
  ],
  "folder-kanban": [
    "files development",
    "board project tasks",
    { default: "1-3:rise stagger=0.1 @t | Its columns fill from the top, one after another." },
  ],
  "gallery-horizontal": [
    "layout design photography",
    "carousel slides images",
    {
      default:
        "1:pop scale=0.88; 0:nudge x=1.5; 2:nudge x=-1.5 | The outer slides close in on the middle one.",
    },
  ],
  "git-commit-vertical": [
    "development",
    "timeline history version",
    {
      default:
        "0:trace; 1:pop scale=1.25 delay=0.25; 2:trace delay=0.35 | The line runs down through the dot.",
    },
  ],
  "grid-3x3": [
    "layout design",
    "cells table matrix",
    { default: "3,4,1,2:trace stagger=0.1 | Draws its lines in turn." },
  ],
  keyboard: [
    "text devices development",
    "keys typing input",
    {
      default:
        "5,0,2,4,7,1,3:nudge y=1 stagger=0.06 duration=0.25; 6:nudge y=1 delay=0.42 duration=0.25 | Types across its keys, then the space bar.",
    },
  ],
  "text-initial": [
    "text",
    "drop cap paragraph letter",
    { default: "0,1,2:trace stagger=0.12 | Its lines write themselves beside the letter." },
  ],
  "list-tree": [
    "files text layout",
    "hierarchy nested outline",
    {
      default:
        "0:nudge x=1.5; 3,4:trace stagger=0.12; 1,2:nudge x=1.5 delay=0.12 stagger=0.1 | Its branches grow down to each item.",
    },
  ],
  "move-horizontal": [
    "arrows cursors",
    "left right resize scroll",
    { default: "0:nudge x=1.5; 2:nudge x=-1.5 | Its arrows stretch to both sides." },
  ],
  "octagon-alert": [
    "notifications shapes",
    "stop warning danger error",
    {
      default: "0,1:bounce y=-2 | The exclamation mark hops.",
      wiggle: "*:wiggle angle=8 | Shakes in warning.",
    },
  ],
  "panel-bottom": [
    "layout design",
    "drawer dock footer",
    { default: "1:nudge y=-3 | The panel slides up." },
  ],
  "panel-top": [
    "layout design",
    "header navigation bar",
    { default: "1:nudge y=3 | The bar slides down." },
  ],
  pilcrow: [
    "text",
    "paragraph mark format",
    { default: "2:trace; 0,1:trace delay=0.25 stagger=0.1 | Writes the mark." },
  ],
  pipette: [
    "design science",
    "eyedropper colour color picker",
    {
      default: "0,1,2:nudge x=1.5 y=-1.5 | Lifts from the page and dips back in.",
      squeeze: "0,1:squash amount=0.1 @2,22 | Squeezes a drop.",
    },
  ],
  ratio: [
    "layout design photography",
    "aspect shape size",
    { default: "0:nudge rotate=90; 1:nudge rotate=-90 | Its two shapes trade places." },
  ],
  "rectangle-ellipsis": [
    "layout security",
    "password code otp input",
    { default: "3,1,2:pop scale=1.6 stagger=0.1 | Its dots fill in, left to right." },
  ],
  "rectangle-horizontal": [
    "shapes layout design",
    "box input wide",
    { default: "*:trace | Draws its outline." },
  ],
  "rows-3": [
    "layout design",
    "list rows stack",
    { default: "1:nudge y=-1.5; 2:nudge y=1.5 | The middle row opens up." },
  ],
  "separator-horizontal": [
    "text layout",
    "divider split line",
    { default: "0:nudge y=1.5; 2:nudge y=-1.5 | The arrows move away from the line." },
  ],
  sheet: [
    "files text",
    "spreadsheet table cells",
    { default: "1,2,3,4:trace stagger=0.1 | Rules its rows, then its columns." },
  ],
  signature: [
    "text tools",
    "sign autograph contract",
    { default: "0:trace duration=0.9 | Signs on the line." },
  ],
  "sliders-vertical": [
    "account multimedia",
    "fader mixer equaliser settings",
    {
      default:
        "0:nudge y=3; 3:nudge y=-3 delay=0.06; 6:nudge y=2 delay=0.12 | The faders slide up and down.",
    },
  ],
  smile: [
    "emoji account",
    "happy face emoticon",
    {
      default: "0,2:blink; 1:trace delay=0.1 | Blinks and smiles.",
      wiggle: "*:wiggle angle=12 | Rocks with laughter.",
    },
  ],
  "smile-plus": [
    "emoji social",
    "react reaction add emoji",
    { default: "2,4:shift rotate=90; 1,5:blink | Blinks as the plus turns." },
  ],
  "square-code": [
    "development",
    "code block snippet brackets",
    { default: "0:nudge x=-1.2; 1:nudge x=1.2 | Its brackets move apart." },
  ],
  "square-kanban": [
    "development charts",
    "board columns tasks",
    { default: "1-3:rise stagger=0.1 @t | Its columns fill from the top, one after another." },
  ],
  "square-menu": [
    "layout",
    "menu list options dropdown",
    { default: "1-3:trace stagger=0.1 | Its lines appear one after another." },
  ],
  "square-mouse-pointer": [
    "cursors design",
    "context click select inspect",
    { default: "0:nudge x=-1.5 y=-1.5 duration=0.4 | The pointer clicks." },
  ],
  "square-split-horizontal": [
    "layout",
    "divide group half",
    { default: "1:nudge x=1.5; 2:nudge x=-1.5 | The halves move apart." },
  ],
  "square-stack": [
    "layout design files",
    "layers dialog copies",
    { default: "0:nudge x=1.5 y=1.5; 2:nudge x=-1.5 y=-1.5 | The squares gather into a stack." },
  ],
  "table-2": [
    "text files",
    "grid cells rows",
    { default: "0,1:trace stagger=0.15 | Rules its header, then its column." },
  ],
  "text-cursor-input": [
    "text layout",
    "field form type",
    { default: "0,3,4:flash | The cursor blinks." },
  ],
  "text-search": [
    "text",
    "find lookup list filter",
    { default: "3,4:nudge x=-1.5 y=-1.5 | The magnifier looks over the lines." },
  ],
  "toggle-right": [
    "layout account",
    "switch on setting",
    { default: "0:nudge x=-6 | Switches off and back on." },
  ],
  "triangle-alert": [
    "notifications shapes",
    "warning caution danger",
    {
      default: "1,2:bounce y=-2 | The exclamation mark hops.",
      wiggle: "*:wiggle angle=8 | Shakes in warning.",
    },
  ],
  "whole-word": [
    "text",
    "word match letters search",
    {
      default:
        "0,1:bounce y=-1.5; 2,3:bounce y=-1.5 delay=0.12; 4:trace delay=0.2 | The letters hop, then are underlined.",
    },
  ],
  braces: [
    "text development",
    "json code object curly data",
    { default: "0:nudge x=-1.5; 1:nudge x=1.5 | The braces spring apart to make room." },
  ],
  "chart-gantt": [
    "charts time",
    "plan schedule project timeline tasks",
    { default: "0,3,1:trace stagger=0.12 | Its tasks are drawn in, one after another." },
  ],
  "file-diff": [
    "files development",
    "compare changes patch version",
    {
      default:
        "1,2:bounce y=-1.5; 3:bounce y=1.5 delay=0.1 | The plus hops up, then the minus down.",
    },
  ],
  "square-terminal": [
    "development",
    "console command shell log output",
    { default: "0:nudge x=1.5; 1:flash | The prompt leans in and its cursor blinks." },
  ],
  magnet: [
    "shapes",
    "attract pull snap stick",
    { default: "*:wiggle angle=10 | It quivers, as if something were pulling on it." },
  ],
  cookie: [
    "food-beverage",
    "biscuit consent privacy food",
    {
      default: "*:wiggle angle=10 | Rocks like a biscuit on a plate.",
      chips: "1-5:pop scale=1.6 stagger=0.06 | The chips pop one after another.",
    },
  ],
};
