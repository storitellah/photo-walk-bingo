/* =========================================================================
   Photo Walk Bingo by Storitellah — ADMIN CONFIGURATION
   =========================================================================
   Facilitators / administrators: this is the only file you need to edit
   to customize branding, support links, and the built-in prompt library.
   ========================================================================= */

const APP_CONFIG = {
  appName: 'Photo Walk Bingo',
  byline: 'Storitellah',
  bylineUrl: 'https://storitellah.com',
  version: '1.0.0',
  githubRepo: 'https://github.com/your-username/photo-walk-bingo', // GitHub repository placeholder

  /* ------------------------------------------------------------------
     Support the Creator — edit these links freely.
     Set any value to '' (empty string) to hide that entry.
     ------------------------------------------------------------------ */
  support: {
    patreon: 'https://patreon.com/kiberastories',
    kofi: 'https://ko-fi.com/kiberastories',
    mpesa: '+254711254986',
  },

  /* Default settings for first-time visitors */
  defaults: {
    gridSize: 5,          // 3, 4 or 5
    theme: 'classic',     // key from THEMES below
    colorMode: 'auto',    // 'auto' | 'light' | 'dark'
    largeText: false,
    highContrast: false,
    sound: true,
    animations: true,
    mapMode: false,       // record GPS location when a square is completed
  },
};

/* =========================================================================
   PROMPT LIBRARY
   -------------------------------------------------------------------------
   Add unlimited prompts. Each prompt needs a `title`; `description` and
   `example` are optional and shown when a player taps a square.
   ========================================================================= */

const BASE_PROMPTS = [
  { title: 'Reflection', description: 'Find a reflective surface — water, glass, metal.', example: 'A puddle mirroring the sky.' },
  { title: 'Shadow', description: 'Let a shadow be the subject, not the object casting it.', example: 'Long afternoon shadows on a wall.' },
  { title: 'Hands', description: 'Hands at work, at rest, or in conversation.', example: 'A carpenter\u2019s hands mid-task.' },
  { title: 'Red Object', description: 'Something unmistakably red.', example: 'A red door, jacket, or fruit stall.' },
  { title: 'Doorway', description: 'A doorway that hints at a story beyond it.', example: 'An open door with light spilling out.' },
  { title: 'Motion', description: 'Capture or suggest movement.', example: 'A cyclist blurred against a sharp background.' },
  { title: 'Quiet Moment', description: 'A pause in the noise of the day.', example: 'Someone reading alone on a bench.' },
  { title: 'Portrait of a Stranger', description: 'Ask permission, then make a portrait.', example: 'A shopkeeper proud in front of their stall.' },
  { title: 'Signage', description: 'A sign that says more than it means to.', example: 'Hand-painted lettering on a kiosk.' },
  { title: 'Something Broken', description: 'Beauty or story in what\u2019s worn or damaged.', example: 'A cracked window still holding together.' },
  { title: 'Something Beautiful', description: 'Whatever beauty means to you today.', example: 'Light falling on an ordinary street corner.' },
  { title: 'Repeated Pattern', description: 'Rhythm and repetition in the world.', example: 'Rows of identical windows or market crates.' },
  { title: 'Smile', description: 'A genuine smile — invited, never forced.', example: 'Friends laughing at a shared joke.' },
  { title: 'Window', description: 'Look through, at, or out of a window.', example: 'A silhouette framed in a bright window.' },
  { title: 'Bicycle', description: 'A bicycle, moving or resting.', example: 'A loaded delivery bike leaning on a wall.' },
  { title: 'Texture', description: 'Get close: rough, smooth, peeling, woven.', example: 'Peeling paint or woven baskets.' },
  { title: 'Leading Lines', description: 'Lines that pull the eye through the frame.', example: 'A road, railing, or row of poles.' },
  { title: 'Nature', description: 'Nature finding its place, even in the city.', example: 'A plant growing through concrete.' },
  { title: 'Community', description: 'People together, sharing space or purpose.', example: 'A group gathered around a game.' },
  { title: 'Family', description: 'Family in any form you find it.', example: 'A parent and child walking hand in hand.' },
  { title: 'Light', description: 'Make light itself the subject.', example: 'A beam of sun cutting through dust.' },
  { title: 'Colour', description: 'A bold splash or a quiet harmony of colour.', example: 'Bright fabrics against a grey wall.' },
  { title: 'Home', description: 'What home looks like from where you stand.', example: 'Laundry lines between houses.' },
  { title: 'Hope', description: 'A picture that feels like hope.', example: 'New paint on an old building.' },
  { title: 'Change', description: 'Something changing, growing, or disappearing.', example: 'Construction beside something historic.' },
  { title: 'Belonging', description: 'A sign that someone belongs somewhere.', example: 'A name written on a chair or wall.' },
  { title: 'Curiosity', description: 'Someone or something being curious.', example: 'A child peering into a shop window.' },
  { title: 'Water', description: 'Water in any form.', example: 'Rain, a tap, a river, a glass.' },
  { title: 'Street Food', description: 'Food made and shared in public.', example: 'Steam rising from a roadside grill.' },
  { title: 'Morning', description: 'Something that only happens in the morning.', example: 'Shutters opening, first customers.' },
  { title: 'Evening', description: 'The mood of the day winding down.', example: 'Golden light on tired faces.' },
  { title: 'Public Transport', description: 'The vehicles that move a community.', example: 'A matatu, bus, tram, or boda boda.' },
  { title: 'Work', description: 'Labour, skill, and effort.', example: 'A mechanic mid-repair.' },
  { title: 'Celebration', description: 'Joy, big or small.', example: 'Decorations, dancing, or a quiet toast.' },
];

/* =========================================================================
   THEMES
   -------------------------------------------------------------------------
   A theme is a curated subset of prompts (plus optional extra prompts).
   `include` lists titles pulled from BASE_PROMPTS; `extra` adds new ones.
   Add your own themes — they appear automatically in Settings.
   ========================================================================= */

const THEMES = {
  classic: {
    name: 'Classic Mix',
    description: 'The full prompt library — a bit of everything.',
    include: '*',
    extra: [],
  },
  street: {
    name: 'Street Photography',
    description: 'Decisive moments in public space.',
    include: ['Shadow', 'Motion', 'Signage', 'Leading Lines', 'Reflection', 'Public Transport', 'Quiet Moment', 'Repeated Pattern', 'Light', 'Portrait of a Stranger', 'Doorway', 'Window', 'Bicycle', 'Street Food', 'Colour'],
    extra: [
      { title: 'Juxtaposition', description: 'Two things that don\u2019t belong together — together.' },
      { title: 'Layers', description: 'Foreground, middle ground, background all working.' },
      { title: 'Umbrella', description: 'For sun or for rain.' },
      { title: 'Crosswalk', description: 'Life at a crossing.' },
      { title: 'Night Sign', description: 'Neon, LED, or a lit shop front.' },
      { title: 'Lone Figure', description: 'One person in a big scene.' },
      { title: 'Gesture', description: 'A hand or body gesture mid-story.' },
      { title: 'From Behind', description: 'A subject photographed from behind.' },
      { title: 'Framed', description: 'Use an arch, window, or gap as a frame.' },
      { title: 'Waiting', description: 'Someone waiting for something.' },
    ],
  },
  documentary: {
    name: 'Documentary Photography',
    description: 'Everyday life, honestly observed.',
    include: ['Work', 'Hands', 'Community', 'Family', 'Change', 'Home', 'Public Transport', 'Street Food', 'Something Broken', 'Celebration', 'Morning', 'Evening', 'Portrait of a Stranger', 'Belonging', 'Hope'],
    extra: [
      { title: 'Daily Ritual', description: 'A routine repeated every single day.' },
      { title: 'Tools of a Trade', description: 'The objects that make a job possible.' },
      { title: 'Generations', description: 'Different generations in one frame.' },
      { title: 'Local Economy', description: 'Money changing hands, goods moving.' },
      { title: 'Waiting Room', description: 'Any place where people wait.' },
      { title: 'After Hours', description: 'A workplace at rest.' },
      { title: 'Environmental Portrait', description: 'A person in the place that defines them.' },
      { title: 'Detail That Tells All', description: 'One small detail that explains a big story.' },
      { title: 'Contrast of Old & New', description: 'Tradition and modernity side by side.' },
      { title: 'Unposed', description: 'A moment nobody arranged.' },
    ],
  },
  community: {
    name: 'Community Stories',
    description: 'The people and places that hold a neighbourhood together.',
    include: ['Community', 'Family', 'Belonging', 'Celebration', 'Home', 'Hope', 'Smile', 'Work', 'Street Food', 'Change', 'Curiosity', 'Hands'],
    extra: [
      { title: 'Gathering Place', description: 'Where people naturally come together.' },
      { title: 'Helping Hand', description: 'One person helping another.' },
      { title: 'Local Hero', description: 'Someone the neighbourhood relies on.' },
      { title: 'Shared Meal', description: 'Food bringing people together.' },
      { title: 'Community Notice', description: 'A poster, flyer, or announcement.' },
      { title: 'Games & Play', description: 'People playing, any age.' },
      { title: 'Faith & Belief', description: 'A place or moment of belief.' },
      { title: 'Neighbours', description: 'Neighbours being neighbours.' },
      { title: 'Music', description: 'Music being made or enjoyed.' },
      { title: 'Welcome', description: 'Something that says \u201cyou are welcome here\u201d.' },
      { title: 'Pride of Place', description: 'Someone proud of where they are.' },
      { title: 'Voices', description: 'A conversation you can almost hear.' },
      { title: 'The Corner Shop', description: 'The small shop everyone depends on.' },
    ],
  },
  home: {
    name: 'Home',
    description: 'What home means, inside and out.',
    include: ['Home', 'Family', 'Window', 'Doorway', 'Light', 'Quiet Moment', 'Belonging', 'Morning', 'Evening', 'Texture'],
    extra: [
      { title: 'Kitchen Life', description: 'The heart of a home at work.' },
      { title: 'Laundry Line', description: 'Clothes drying — a portrait without people.' },
      { title: 'Favourite Corner', description: 'A corner someone loves.' },
      { title: 'Threshold', description: 'The line between inside and outside.' },
      { title: 'Objects of Memory', description: 'A thing kept for its story.' },
      { title: 'Rooftops', description: 'The view above the street.' },
      { title: 'House Plant', description: 'Green life indoors.' },
      { title: 'Homecoming', description: 'Someone arriving home.' },
      { title: 'Keys', description: 'Keys, locks, and what they protect.' },
      { title: 'Bed Time', description: 'A place of rest.' },
      { title: 'A Meal Made', description: 'Food prepared with care.' },
      { title: 'Front Step', description: 'Life on a doorstep.' },
      { title: 'Curtains', description: 'What curtains hide or reveal.' },
      { title: 'Home Repairs', description: 'A home being cared for.' },
      { title: 'Garden Patch', description: 'Something growing at home.' },
    ],
  },
  identity: {
    name: 'Identity',
    description: 'Who we are and how we show it.',
    include: ['Portrait of a Stranger', 'Hands', 'Smile', 'Belonging', 'Reflection', 'Colour', 'Celebration', 'Curiosity', 'Family', 'Hope'],
    extra: [
      { title: 'Self-Portrait', description: 'You, with or without a mirror.' },
      { title: 'Style Statement', description: 'Clothing or accessories that speak.' },
      { title: 'Hair Story', description: 'Hair as identity and art.' },
      { title: 'Tattoo or Mark', description: 'A permanent story on skin (with permission).' },
      { title: 'Name & Nameplate', description: 'A name displayed with pride.' },
      { title: 'Heritage', description: 'A sign of where someone comes from.' },
      { title: 'What I Carry', description: 'The things someone carries every day.' },
      { title: 'My Team', description: 'Colours, badges, and allegiances.' },
      { title: 'Language', description: 'Words in the languages of your streets.' },
      { title: 'Two Sides', description: 'Two sides of one person or place.' },
      { title: 'Role Model', description: 'Someone who inspires someone else.' },
      { title: 'Becoming', description: 'A picture of who you\u2019re becoming.' },
      { title: 'Eyes', description: 'A story told through eyes alone.' },
      { title: 'Silhouette', description: 'Identity without a face.' },
      { title: 'Uniform', description: 'What a uniform says about a person.' },
    ],
  },
  nature: {
    name: 'Nature',
    description: 'The living world, wherever you find it.',
    include: ['Nature', 'Water', 'Light', 'Texture', 'Repeated Pattern', 'Morning', 'Evening', 'Something Beautiful', 'Reflection', 'Quiet Moment'],
    extra: [
      { title: 'Wildflower', description: 'A flower nobody planted.' },
      { title: 'Insect Life', description: 'The tiny world at work.' },
      { title: 'Bird', description: 'A bird in flight or at rest.' },
      { title: 'Tree Character', description: 'A tree with personality.' },
      { title: 'Sky Drama', description: 'Clouds, weather, or wide blue.' },
      { title: 'Leaf Detail', description: 'Veins, edges, decay, or dew.' },
      { title: 'Animal Neighbour', description: 'Cats, dogs, goats — urban wildlife counts.' },
      { title: 'Roots', description: 'Roots gripping the earth (or the pavement).' },
      { title: 'Seasons Turning', description: 'Evidence of the season changing.' },
      { title: 'Green Takeover', description: 'Nature reclaiming a human space.' },
      { title: 'Stone & Rock', description: 'Geology underfoot.' },
      { title: 'Wind Made Visible', description: 'Show the wind without seeing it.' },
      { title: 'Sunlight Through Leaves', description: 'Light filtered by green.' },
      { title: 'Water\u2019s Edge', description: 'Where water meets land.' },
      { title: 'Tiny Landscape', description: 'A whole world in one square metre.' },
    ],
  },
  architecture: {
    name: 'Architecture',
    description: 'Buildings, structures, and built space.',
    include: ['Doorway', 'Window', 'Leading Lines', 'Repeated Pattern', 'Texture', 'Shadow', 'Something Broken', 'Change', 'Light', 'Reflection'],
    extra: [
      { title: 'Looking Up', description: 'Shoot straight up at a structure.' },
      { title: 'Staircase', description: 'Steps as sculpture.' },
      { title: 'Symmetry', description: 'Perfect (or nearly perfect) balance.' },
      { title: 'Facade Detail', description: 'One small piece of a big face.' },
      { title: 'Under Construction', description: 'A building becoming itself.' },
      { title: 'Roofline', description: 'Where buildings meet sky.' },
      { title: 'Materials', description: 'Brick, tin, glass, mud, concrete.' },
      { title: 'Bridge', description: 'Anything that crosses anything.' },
      { title: 'Corner Building', description: 'A building holding a corner.' },
      { title: 'Interior Volume', description: 'The feeling of space inside.' },
      { title: 'Decay & Grace', description: 'An ageing structure with dignity.' },
      { title: 'Human Scale', description: 'A person showing how big a building is.' },
      { title: 'Gate & Fence', description: 'Boundaries built to last.' },
      { title: 'Improvised Structure', description: 'Built with what was available.' },
      { title: 'Geometric Shadow', description: 'Architecture drawing with shadow.' },
    ],
  },
  markets: {
    name: 'Markets',
    description: 'Commerce, colour, and conversation.',
    include: ['Street Food', 'Work', 'Hands', 'Colour', 'Signage', 'Community', 'Repeated Pattern', 'Smile', 'Morning', 'Public Transport'],
    extra: [
      { title: 'The Stall', description: 'A vendor\u2019s stage, fully set.' },
      { title: 'Fresh Produce', description: 'Fruit and vegetables in their glory.' },
      { title: 'The Deal', description: 'A negotiation in progress.' },
      { title: 'Scales & Measures', description: 'Weighing, counting, measuring.' },
      { title: 'Stacked & Piled', description: 'Goods arranged with skill.' },
      { title: 'Market Portrait', description: 'A vendor who agreed to be photographed.' },
      { title: 'Money', description: 'Cash, mobile money, the till.' },
      { title: 'Carrying', description: 'Heavy loads, clever solutions.' },
      { title: 'Spices & Grains', description: 'Colour and texture you can smell.' },
      { title: 'Closing Time', description: 'The market winding down.' },
      { title: 'The Regular', description: 'A customer everyone knows.' },
      { title: 'Handwritten Prices', description: 'Numbers with personality.' },
      { title: 'Fabric & Textiles', description: 'Cloth in colour and pattern.' },
      { title: 'Second-Hand Treasure', description: 'Mitumba magic — one item with history.' },
      { title: 'Market Sounds', description: 'A photo you can hear.' },
    ],
  },
  portraits: {
    name: 'Portraits',
    description: 'Faces, expressions, and presence.',
    include: ['Portrait of a Stranger', 'Smile', 'Hands', 'Light', 'Shadow', 'Window', 'Curiosity', 'Family', 'Work', 'Quiet Moment'],
    extra: [
      { title: 'Window Light Portrait', description: 'One face, one window, no flash.' },
      { title: 'Laughing Portrait', description: 'Caught mid-laugh.' },
      { title: 'Serious Gaze', description: 'Direct eye contact, no smile.' },
      { title: 'Profile', description: 'A face from the side.' },
      { title: 'Portrait with Prop', description: 'A person and their meaningful object.' },
      { title: 'Elder', description: 'A portrait of experience (with permission).' },
      { title: 'Young Photographer', description: 'A portrait of someone else shooting.' },
      { title: 'Double Portrait', description: 'Two people, one relationship.' },
      { title: 'Hat or Headwrap', description: 'Headwear framing a face.' },
      { title: 'In Their Element', description: 'Someone exactly where they belong.' },
      { title: 'Half in Shadow', description: 'A face split by light.' },
      { title: 'Candid Focus', description: 'Deep concentration, unaware of camera.' },
      { title: 'Reflected Portrait', description: 'A face in a mirror or window.' },
      { title: 'Through Something', description: 'A portrait shot through glass, fabric, leaves.' },
      { title: 'Back-lit', description: 'Light from behind, glow around the subject.' },
    ],
  },
  storytelling: {
    name: 'Visual Storytelling',
    description: 'Frames that ask and answer questions.',
    include: ['Quiet Moment', 'Motion', 'Change', 'Hope', 'Curiosity', 'Something Broken', 'Something Beautiful', 'Leading Lines', 'Celebration', 'Evening'],
    extra: [
      { title: 'Beginning', description: 'A photo that starts a story.' },
      { title: 'Middle', description: 'A story at its turning point.' },
      { title: 'Ending', description: 'A photo that closes a story.' },
      { title: 'Before & After', description: 'One frame implying both.' },
      { title: 'The Question', description: 'A photo that makes the viewer ask \u201cwhy?\u201d' },
      { title: 'Cause & Effect', description: 'Show what happened and what it did.' },
      { title: 'Missing Person', description: 'A story told by someone\u2019s absence.' },
      { title: 'Scale Surprise', description: 'Something unexpectedly big or small.' },
      { title: 'Tension', description: 'Two elements pulling against each other.' },
      { title: 'Relief', description: 'The moment after tension breaks.' },
      { title: 'Foreshadowing', description: 'A hint of what\u2019s coming.' },
      { title: 'Plot Twist', description: 'A frame that reads differently on second look.' },
      { title: 'The Narrator', description: 'A detail that explains the whole scene.' },
      { title: 'Chapter Title', description: 'A photo that could name a chapter.' },
      { title: 'Epilogue', description: 'What remains after the story ends.' },
    ],
  },
};
