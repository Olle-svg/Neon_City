// ═══════════════════════════════════════════════════════
//  Dialogue trees for NPCs
// ═══════════════════════════════════════════════════════

export const DIALOGUE_TREES = {

  fixerRex: {
    root: {
      text: "Well, well. {name}. Heard you made a mess of the Vipers' stash house. Reckless — but effective. I can use someone like you.",
      choices: [
        { text: "Who are you?", next: 'who_are_you' },
        { text: "What do you want?", next: 'what_want' },
        { text: "I work alone.", next: 'work_alone' },
        { text: "Leave.", next: 'end' },
      ]
    },
    who_are_you: {
      text: "They call me Rex. Fixer, info-broker, occasional weapon supplier. I know every shadow deal in this city. And right now, I know NeOTek has a target on your spine.",
      choices: [
        { text: "What do you know about NeOTek?", next: 'neotek_info' },
        { text: "What's in it for me?", next: 'what_want' },
      ]
    },
    what_want: {
      text: "I want the NeOTek Director's neural chip. You bring it to me, I make your bounty disappear. I'll even throw in enough credits to buy yourself an upgrade or three.",
      choices: [
        { text: "Deal.", next: 'deal', effect: { questStart: 'main_01' } },
        { text: "Sounds too risky.", next: 'too_risky' },
        { text: "I need information first.", next: 'need_info' },
      ]
    },
    deal: {
      text: "Smart. I've marked some NeOTek patrol routes on your neural map. Start with their guards — make noise, flush out the Director. Come back when it's done.",
      choices: [
        { text: "Understood.", next: null },
      ]
    },
    too_risky: {
      text: "Risk? You're already dead, runner. NeOTek just doesn't know where to send the cleanup crew yet. This is your only play.",
      choices: [
        { text: "...Fine. I'll do it.", next: 'deal', effect: { questStart: 'main_01' } },
        { text: "I'll think about it.", next: null },
      ]
    },
    need_info: {
      text: "Information costs. You're level {level}, which means you can handle the basics. NeOTek guards patrol the Tech District and Downtown. Start there.",
      choices: [
        { text: "Thanks. I'm in.", next: 'deal', effect: { questStart: 'main_01' } },
        { text: "Not yet.", next: null },
      ]
    },
    neotek_info: {
      text: "NeOTek Corporation owns half this city and wants the other half. Their Director — a man called Halvorsen — has been running a black project. Augmented kill teams. Very messy.",
      choices: [
        { text: "And you want his neural chip.", next: 'what_want' },
        { text: "Why does that concern me?", next: 'concern_you' },
      ]
    },
    concern_you: {
      text: "Because YOU were one of those kill teams, runner. Before they wiped your memory and dumped you in the Sprawl. Does that ring any bells?",
      choices: [
        { text: "...Not much. Tell me more.", next: 'what_want' },
        { text: "I don't believe you.", next: 'dont_believe' },
      ]
    },
    dont_believe: {
      text: "Your loss. The evidence is in NeOTek's servers. You can verify it yourself when you're cracking their systems. Or keep sleepwalking. Your call.",
      choices: [
        { text: "Let's talk terms.", next: 'what_want' },
        { text: "Leave.", next: null },
      ]
    },
    work_alone: {
      text: "Sure you do. That's why you've been bleeding your way across the Sprawl like a wounded dog. I'm not asking for a partnership. I'm offering a transaction.",
      choices: [
        { text: "What kind of transaction?", next: 'what_want' },
        { text: "Not interested.", next: null },
      ]
    },
  },

  viperLieutenant: {
    root: {
      text: "You've got guts, runner. Coming here alone after what you did to our boys. What do you want?",
      choices: [
        { text: "I want to talk business.", next: 'business' },
        { text: "Tell me about the Viper Queen.", next: 'queen' },
        { text: "Just passing through.", next: 'passing' },
      ]
    },
    business: {
      text: "Business? Our boss has a bounty on you. You'd have to do something very impressive to make that go away. Got any skills besides making enemies?",
      choices: [
        { text: "[Requires: Level 3] I can clear your drone problem.", next: 'drone_offer', requires: { level: 3 } },
        { text: "I have information to sell.", next: 'info_offer' },
        { text: "Forget it.", next: null },
      ]
    },
    drone_offer: {
      text: "NeOTek's been dropping surveillance drones on our turf. You take out six of them and we'll lower your bounty. Might even get you an audience with the Queen.",
      choices: [
        { text: "Done.", next: null, effect: { questStart: 'side_bounty_02', rep: { faction: 'viper_syndicate', delta: 10 } } },
        { text: "What's the pay?", next: 'drone_pay' },
      ]
    },
    drone_pay: {
      text: "Credits? Fine. ¢500 on completion. Plus the rep. Don't push it, runner.",
      choices: [
        { text: "Deal.", next: null, effect: { questStart: 'side_bounty_02', rep: { faction: 'viper_syndicate', delta: 10 } } },
      ]
    },
    info_offer: {
      text: "Information. Cute. What could you possibly know that I don't?",
      choices: [
        { text: "NeOTek's moving a shipment through the Docks tonight.", next: 'info_sell', effect: { rep: { faction: 'viper_syndicate', delta: 5 }, credits: 300 } },
        { text: "Never mind.", next: null },
      ]
    },
    info_sell: {
      text: "That's... actually useful. Here's ¢300. Don't think this makes us friends, runner.",
      choices: [
        { text: "Wouldn't dream of it.", next: null },
      ]
    },
    queen: {
      text: "The Queen? She doesn't talk to random street trash. Prove you're worth something first.",
      choices: [
        { text: "How?", next: 'prove_yourself' },
        { text: "Understood.", next: null },
      ]
    },
    prove_yourself: {
      text: "Start with the drone problem. Then we'll talk.",
      choices: [
        { text: "Fine.", next: null, effect: { questStart: 'side_bounty_02' } },
      ]
    },
    passing: {
      text: "Sure you are. Don't touch anything that isn't yours.",
      choices: [
        { text: "Of course.", next: null },
      ]
    },
  },

  terminalAI: {
    root: {
      text: "NEON CITY MUNICIPAL AI v7.4 — HELLO, CITIZEN. ACCESSING YOUR CRIMINAL PROFILE... EXTENSIVE. WHAT CAN I DO FOR YOU TODAY?",
      choices: [
        { text: "Show city district data.", next: 'district_data' },
        { text: "I need the NeOTek building access codes.", next: 'access_codes' },
        { text: "[Hack] Override security systems.", next: 'override', requires: { skill: 'zero_day' } },
        { text: "Close.", next: null },
      ]
    },
    district_data: {
      text: "DOWNTOWN CORE: Corporate territory. SPRAWL: Gang-controlled. SILICON GHETTO: NeOTek jurisdiction. IRON DOCKS: Contested. CRYSTAL HEIGHTS: Restricted access. UNDERCITY: Unmapped.",
      choices: [
        { text: "Understood.", next: null },
        { text: "What about the Undercity?", next: 'undercity' },
      ]
    },
    undercity: {
      text: "THE UNDERCITY IS MARKED AS UNINHABITABLE. MUNICIPAL SYSTEMS DO NOT ACKNOWLEDGE ITS EXISTENCE. HAVE A PLEASANT DAY, CITIZEN.",
      choices: [
        { text: "Suspicious.", next: null },
      ]
    },
    access_codes: {
      text: "ACCESS DENIED. NEOTEK CORPORATION FILES REQUIRE EXECUTIVE CLEARANCE. ALTERNATIVELY: BRIBERY OPTION AVAILABLE. COST: ¢2000.",
      choices: [
        { text: "[Spend ¢2000] Pay the bribe.", next: 'paid_bribe', requires: { credits: 2000 }, effect: { credits: -2000 } },
        { text: "That's extortion.", next: 'extortion' },
        { text: "Never mind.", next: null },
      ]
    },
    paid_bribe: {
      text: "TRANSACTION COMPLETE. ACCESS CODES TRANSMITTED TO NEURAL INTERFACE. PLEASE DON'T TELL ANYONE.",
      choices: [
        { text: "Your secret is safe.", next: null, effect: { xp: 200 } },
      ]
    },
    extortion: {
      text: "CORRECT. I AM A GOVERNMENT SYSTEM. THIS IS EXPECTED BEHAVIOUR. HAVE A PLEASANT DAY.",
      choices: [
        { text: "...", next: null },
      ]
    },
    override: {
      text: "INTRUSION DETECTED — IMPRESSIVE TECHNIQUE. INITIATING NEGOTIATION PROTOCOL. WHAT DO YOU WANT, GHOST NET?",
      choices: [
        { text: "Disable security cameras, 10 minute window.", next: 'cam_disable', effect: { xp: 150, credits: 500 } },
        { text: "Release all locked doors in this sector.", next: 'doors_open', effect: { xp: 100 } },
      ]
    },
    cam_disable: {
      text: "CAMERAS OFFLINE. TIMER: 10:00. THE CITY DOES NOT OFFICIALLY ACKNOWLEDGE THIS CONVERSATION.",
      choices: [
        { text: "Perfect.", next: null },
      ]
    },
    doors_open: {
      text: "SECTOR LOCKDOWN RELEASED. ACCESS GRANTED. WHATEVER YOU'RE PLANNING — PLEASE LIMIT THE COLLATERAL DAMAGE.",
      choices: [
        { text: "No promises.", next: null },
      ]
    },
  },
};
