/* Signal set: Home networks and computers (docs/plan-shops.md, Wave B rank 8; design sheet docs/shops/computers.md).
   Wi-Fi, mesh nodes, cable modems, switches, a camera on a powered cable, name lookups, a work VPN and a speed test, on
   the network skin. Easiest first. Each job is { id, skin, says, rig, herring?, decoy?, scene, move, grade, questions?,
   how }, as in src/sigpacks/6-electrical.js; grade is the planned grade (1 Trainee, 2 Apprentice, 3 Practitioner,
   4 Senior), to be checked against real players. how is the how-it-works card shown in the Field manual after the job
   is solved. The set names its shop (`shop: 'computers'`, src/ext/shell.js). test/test-homenet.js checks the set and
   pins its pars. Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'hn-printer': 'A family kitchen with a small inkjet printer on the counter and a laptop at the table. Last weekend the internet company swapped the old router for a new one with a new network name and password. The family typed the new password into the laptop and the phones that same day. Since then nobody has managed to print anything.',
    'hn-dns': 'A busy house with one laptop, a streaming stick on the TV and a router on the bookshelf. Next to the router sits a small box a teenager set up a year ago to block ads for the whole family. The laptop installed updates overnight, and this morning it shows an error page for every site. The streaming stick on the TV keeps playing shows, and the lights on the router look like they always do.',
    'hn-mesh': 'A long ranch house with a mesh Wi-Fi system. The main unit sits by the front door, with two satellites, one in the upstairs bonus room and one in the den at the far end. Last month the den satellite was moved behind the new TV cabinet to hide it. Since then, shows in the den stall and drop to a blurry picture. The kids upstairs stream all evening without trouble.',
    'hn-poe': 'A front porch with a camera under the eave, fed by one network cable that also carries its power. The cable runs back to a small box under the desk in the study, called an injector. It takes a cord from the network switch and has its own plug-in supply at the wall. The camera app has shown the porch camera as offline since a thunderstorm two nights ago. The desk PC on the same switch works as usual.',
    'hn-splitter': 'A two-story house on cable internet. The cable comes in at the basement, where a splitter feeds the TV box in the family room and a run up to the office, where the gateway sits on a shelf. The internet in the office has been slow for weeks, while the TV box shows every channel clearly. Another company already offered a new gateway for a monthly fee.',
    'hn-gigabit': 'A home office over the garage, wired to a closet switch through a patch panel and a cable in the wall. Copying a big video folder from the office PC to the backup drive takes hours. The laptop plugged in right next to the switch copies the same folder in minutes. Last month an electrician added an outlet in the office, and the desk was moved across the room the same week.',
    'hn-speed': 'A town house with a fast fiber plan, paid for by the month. The owner runs a speed test on a phone every evening from the couch, and it never shows more than a small part of the plan. The desk PC upstairs, on a cable to the router, downloads games quickly. The phone has a privacy app that sends its traffic through a server in another state.',
    'hn-vpn': 'A spare bedroom used as a home office two days a week. The internet company replaced the old router with a new model last Friday. Since Monday the work laptop browses the web fine, but the work VPN never connects, so no shared drive or work file opens. The help desk at work suggested reinstalling the VPN app, or sending the laptop in.',
    'hn-stream': 'A living room with a smart TV and a game console side by side under the window, both on Wi-Fi. Movies on the TV play without a hiccup all evening. Online games on the console stutter, and other players seem to jump around the screen. The desk PC in the hall, on a cable to the router, plays the same game smoothly.',
    'hn-modem': 'An older house where the cable line comes in buried from the street, through a small metal block on the side wall, and along the baseboard to the modem in the office. Every evening the internet starts dropping, and video calls freeze for a few seconds at a time. The online light on the modem never blinks off. The cable company sent a new modem last year, and the trouble came back in the fall.',
    'hn-loop': 'A big family house with a network switch in the hall closet feeding cables to most rooms. Since Saturday the office PC and the den TV crawl, and pages take ages to open. The phone on Wi-Fi is fast in every room. On Saturday the whole house was tidied for a party. The playroom was rearranged, the printer was moved, the garage bench was cleared, and things were plugged back in by whoever was nearest.',
    'hn-multicast': 'A small home office with four security cameras around the house, recorded on a box in the network closet. The Wi-Fi in the office keeps stopping and starting, and video calls freeze. A new Wi-Fi access point went up on the ceiling last month and changed nothing. Two weeks before that, a power cut knocked everything in the house off for an hour.'
  };
  var MOVES = { 'hn-printer': 'free', 'hn-dns': 'guess', 'hn-mesh': 'compare', 'hn-poe': 'twoneeds', 'hn-splitter': 'ports', 'hn-gigabit': 'walk',
    'hn-speed': 'split', 'hn-vpn': 'flip', 'hn-stream': 'hidden', 'hn-modem': 'shape', 'hn-loop': 'neighbor', 'hn-multicast': 'upstream' };
  var GRADES = { 'hn-printer': 1, 'hn-dns': 2, 'hn-mesh': 2, 'hn-poe': 2, 'hn-splitter': 2, 'hn-gigabit': 3, 'hn-speed': 3, 'hn-vpn': 3,
    'hn-stream': 3, 'hn-modem': 4, 'hn-loop': 4, 'hn-multicast': 4 };
  // The work order: questions the users can be asked, and what they answer.
  var QUESTIONS = {
    'hn-printer': [['When did printing stop?', 'The day the new router went in.'], ['Does the printer turn on?', 'Yes. Its screen lights up and it says it is ready.']],
    'hn-dns': [['What do the sites show?', 'An error page that says the site cannot be found.'], ['Did anything change?', 'Nothing we know of. The power blinked last night.']],
    'hn-mesh': [['When did it start?', 'About when we moved the den unit behind the TV cabinet.'], ['Does it happen upstairs?', 'Never. The kids stream all evening.']],
    'hn-poe': [['When did it go offline?', 'During the thunderstorm two nights ago.'], ['Is the desk PC fine?', 'Yes. It is on the same switch and works all day.']],
    'hn-splitter': [['How long has it been slow?', 'Weeks. It crept up on us.'], ['Is the TV fine?', 'Every channel is clear.']],
    'hn-gigabit': [['Is the laptop faster?', 'Next to the switch it copies the folder in minutes.'], ['What changed lately?', 'An electrician added an outlet in the office last month, and we moved the desk.']],
    'hn-speed': [['Where do you run the test?', 'On my phone, from the couch.'], ['Is anything else slow?', 'Not really. The PC upstairs downloads fast.']],
    'hn-vpn': [['When did the VPN stop?', 'The first workday after the new router went in. The laptop also took a big update that weekend.'], ['Does it work anywhere else?', 'I have not tried it anywhere else.']],
    'hn-stream': [['Do movies ever stall?', 'Never. They start a little slowly and then play fine.'], ['Is the hall PC on Wi-Fi?', 'No. It has a cable to the router.']],
    'hn-modem': [['When does it drop?', 'Mostly in the evening, and worse when it rains.'], ['Does the online light go off?', 'Never. It stays on the whole time.']],
    'hn-loop': [['When did it start?', 'Saturday afternoon, after the big tidy-up.'], ['Is the console in use?', 'No. It has been off since then.']],
    'hn-multicast': [['When did it start?', 'Right after a power cut, a couple of weeks before the new access point.'], ['Is the wired PC fine?', 'Yes. The desk PC on a cable never stops.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'hn-printer': ['How a printer joins the Wi-Fi',
      'A Wi-Fi printer joins the network the way a laptop does: it needs the network name and the password, and it keeps them in its own memory. When a router is replaced and the name or password changes, every device has to join again. People rejoin their laptops and phones, and the printer, which nobody touches, is left on a network that no longer exists.\n\n' +
      'The laptop browsing fine cleared the modem and the router. A link check showed nothing passing between the router and the printer, while the printer itself powered up and said it was ready. A technician opens the Wi-Fi setup menu on the printer and joins it to the new network, then prints a network status page to confirm it has an address.\n\n' +
      'Many printers only use the 2.4 GHz band. If the new router has separate names for each band, pick the 2.4 GHz one for the printer.'],
    'hn-dns': ['How name lookups work at home',
      'Every website has a number, its address. When you type a name, the device first asks a name server (DNS) for the number, then connects to it. At home the router hands every device the address of the name server to ask. Here that was the ad blocking box, which answers lookups itself and asks an outside server for the rest.\n\n' +
      'The box had stopped answering, so every lookup failed and every site showed an error, while the connection itself was fine. The streaming stick kept playing because some devices ask an outside name server of their own. A technician pings a known address by number, then asks for a name directly from the box and from a public server. Numbers work and names fail: it is the lookup.\n\n' +
      'Set a second name server in the router so the house keeps working when one box goes down.'],
    'hn-mesh': ['How mesh satellites reach the main unit',
      'A mesh system has a main unit wired to the modem and satellites around the house. Each satellite talks to the main unit over its own radio link, the backhaul, and then serves the devices near it. Everything a satellite serves can only be as fast as its backhaul.\n\n' +
      'The upstairs satellite worked, which cleared the modem and the main unit. In the den, the backhaul read slow, and everything after it was slow too. Moving the satellite behind a TV cabinet put wood, glass and the TV itself in the radio path. A technician checks the backhaul strength in the mesh app, then moves the satellite to open air, about halfway between the main unit and the dead spot.\n\n' +
      'Where a cable can be run, a wired backhaul between the units is faster and steadier than any radio link.'],
    'hn-poe': ['How one cable powers a camera',
      'Power over Ethernet (PoE) sends power down the same network cable as the data. Here a small injector took the data from the switch and the power from its own brick, and put both onto the long cable to the porch. The camera needs both at once: data alone gives it nothing to run on, and power alone leaves it with no network.\n\n' +
      'The desk PC on the same switch cleared the network side. A link check showed data reaching the injector and no power coming from its brick, so the camera got no power at all. Thunderstorms can kill small power bricks through the outlet. A technician checks the light on the injector, then tries a known-good brick before blaming the camera or the long cable.\n\n' +
      'A network cable run, power or not, has a limit of about 100 meters (328 feet).'],
    'hn-splitter': ['How a cable line is shared out',
      'Cable internet and cable TV arrive on the same coax line. A splitter divides it, and each split costs some signal: a two-way split takes about half, more ways take more. Every extra joint, and every old, thin run of cable, costs a little more. In this house the TV box and the gateway need the same strength of signal, so a clear picture says the line is good as far as the split.\n\n' +
      'The clear TV picture cleared the line from the street to the splitter. Checks along the run up to the office read full strength leaving the splitter and low after a barrel joint in the wall. So the gateway was getting a poor signal, not making one. The joint had corroded. A technician reads the signal levels on the gateway status page, then replaces old joints and extra splitters until the levels are in range.\n\n' +
      'Cap or remove unused splitter ports and use one good splitter, not a chain of small ones.'],
    'hn-gigabit': ['Why a gigabit link falls back to 100',
      'A gigabit network link uses all four pairs of wires in the cable. The older 100 megabit standard uses only two. When one pair is cut or not seated in a jack, the two ends agree on the slower speed and carry on. So the link light still comes on and everything works, ten times slower.\n\n' +
      'The laptop at the switch was fast, which cleared the switch. Walking the link checks out along the path found full speed at the patch panel and the cable in the wall, and slow from the wall jack on. The new outlet had gone in beside it, and the wires on the back of the jack had been pulled when the box was opened. A technician checks the link speed the computer reports, then tests the cable and presses the wires back into the jack.\n\n' +
      'Keep network cable away from power wiring, and never bend it tightly at the back of a box.'],
    'hn-speed': ['Why a speed test can mislead',
      'A speed test measures the whole path from the device to a test server, not just the internet line. A phone on Wi-Fi, an app that sends traffic through a far-away server, or a test server that is busy can all make the result low while the line itself is fine.\n\n' +
      'The desk PC on a cable was fast, which cleared the modem and the router. Checks along the phone path found normal speed at every step, right up to the app that does the measuring, and a low reading only in its result. The speed app had picked a test server on another continent, so it timed that long trip and not the line. The privacy app looked guilty, but it was passing traffic at full speed. A technician runs the test on a wired computer at the router first, then on Wi-Fi with any VPN off, and compares.\n\n' +
      'The internet company measures your plan at the modem, so test there before you call them.'],
    'hn-vpn': ['How a work VPN gets through a home router',
      'A work VPN builds a private tunnel from the laptop to the office over the internet. Some VPNs use traffic that a router has to be told to let through. A new router can come with that setting off, or with a firewall rule that drops the traffic. Ordinary browsing still works, so the home network looks fine.\n\n' +
      'Turning on the phone hotspot gave the laptop a second way out that skipped the home router, and the work files came back at once. That cleared the laptop, its VPN app and the office end in one step, and left only the home path. A technician then turns on VPN passthrough for that kind of VPN in the router, or asks the work help desk which ports it needs.\n\n' +
      'A hotspot test is the quickest way to tell a home network problem from a laptop problem.'],
    'hn-stream': ['Why movies play fine when games stutter',
      'Streaming apps keep a buffer: they download a few seconds or minutes of the movie ahead of where you are watching. If data arrives late or unevenly, the buffer covers it and the picture never stops. A game, or a video call, cannot wait, so any jitter, small uneven delays, shows at once.\n\n' +
      'The smooth TV proved nothing, because its buffer hides what comes into it. The wired hall PC cleared the modem and the router. Watching the traffic over time found jitter already on the living room Wi-Fi before it split to the TV and the console. A neighbor network on the same channel, or a baby monitor or microwave nearby, can do that. A technician scans the channels, moves the router to a clear one or to 5 GHz, and wires the console if a cable can reach it.\n\n' +
      'A ping test that runs for a few minutes shows jitter that a speed test hides.'],
    'hn-modem': ['Why the online light can stay on',
      'A cable modem online light only says the modem has signed on to the cable company. It stays on while the line under it loses data in bursts. The modem keeps a log of those errors, and the cable company can read the signal from its end.\n\n' +
      'A link check read normal everywhere, because a line that loses packets still carries traffic between the gaps. Watching the traffic over time showed the loss starting at the ground block on the side wall, where the outdoor line joins the house cable. Water gets into outdoor connectors, and the loss changes with rain and temperature, which is why it came in the evenings. A technician reads the modem log for timeout errors, then checks and replaces the outdoor connectors and the block.\n\n' +
      'A new modem cannot fix a line problem. Read the log and the signal levels before replacing it.'],
    'hn-loop': ['How one cable can slow a whole network',
      'A home switch sends some traffic to every port: broadcasts that ask who is where. If a cable joins two ports of the same network, those broadcasts go round and round, multiplying until they fill every link. This is a broadcast storm.\n\n' +
      'The phone on Wi-Fi was still fast, which cleared the modem and the router. This router keeps its Wi-Fi apart from the wired side. Everything on the closet switch crawled, so the trouble was the switch or something swamping it. A link check on the playroom port showed nothing usable coming out of it: the spare cable had been plugged back into a second wall jack, joining the network to itself. A technician watches the switch lights, which blink nonstop in a storm, and unplugs ports one at a time until the rest calm down.\n\n' +
      'Label wall jacks, and coil spare cables away instead of leaving them plugged in at one end.'],
    'hn-multicast': ['How camera video can swamp the Wi-Fi',
      'Many camera recorders send their video as multicast, one stream for anyone who asks. A good switch learns which ports asked, a feature called IGMP snooping. With it off, the switch sends every stream out of every port. A wired PC barely notices. A Wi-Fi access point has to send all of it over the air at its slowest rate, and its traffic keeps stopping and starting.\n\n' +
      'The power cut had reset the closet switch and turned snooping off, so it passed far more traffic on than it was asked to. A link check on its output read fast, more than the network needed, and the access point after it kept cutting in and out. A new access point got the same flood. A technician turns IGMP snooping back on, saves the setting, and checks the recorder streams.\n\n' +
      'After any power cut or reset, check that the switch settings came back.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'network';
    var j = { id: id, skin: 'network', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'homenet', shop: 'computers', area: 'Machines and tech', title: 'Home networks and computers', blurb: 'Wi-Fi, mesh, cable modems, switches and the gear on them. Read the lights and the logs before you buy a new box.', jobs: [

    // 1. Grade 1. The laptop clears the modem and the router; one check finds where the printer lost its way.
    job('hn-printer', [['Printer', 'dark'], ['Laptop', 'steady']], { title: 'Nobody can print',
      story: 'Nothing prints from the laptop, and the printer shows offline. The laptop browses fine. I think the printer is broken.',
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('wire', 2, 0, 'Laptop Wi-Fi', [1]), p('load', 3, 0, 'Laptop', [2]),
        p('wire', 2, 2, 'Printer Wi-Fi', [1]), p('load', 3, 2, 'Printer', [4])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'The modem brings the internet in and the router shares it out. Each device joins the router by Wi-Fi with the network name and password. The laptop and the printer each have their own link to the router, and each one shows whether that link works.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection, new last weekend.', 2: 'Laptop Wi-Fi: the laptop link to the router.',
          3: 'Laptop: the family laptop.', 4: 'Printer Wi-Fi: the printer link to the router.', 5: 'Printer: the inkjet on the counter.' },
        notes: ['Tip: look at what you can see for free first. If one device works, everything it shares with the other one works too.',
          'Symptom: one device offline, another on the same router fine. Check what the offline one has to itself.'] } },
      { herring: 'Printer' }),

    // 2. The customer blames the router, but the streaming stick clears it. Then the lookup path.
    job('hn-dns', [['Laptop', 'dark'], ['TV stick', 'steady'], ['Router lights', 'steady']], { title: 'No site will open',
      story: 'No website opens on the laptop. The TV stick still streams and the router lights look normal. I bet the router is dying.',
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('meter', 2, 0, 'Router lights', [1]), p('wire', 2, 1, 'Home Wi-Fi', [1]),
        p('load', 3, 0, 'TV stick', [3]), p('wire', 3, 2, 'Ad blocker', [3]), p('wire', 4, 2, 'Outside DNS', [5]), p('and', 5, 1, 'Browser', [3, 6]),
        p('load', 6, 1, 'Laptop', [7])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'The modem brings the internet in and the router shares it out over the home Wi-Fi. Before a site opens, the laptop has to ask for the address of that site. The router tells every device to ask the box on the bookshelf, which asks an outside name server for anything it does not know. A web page opens only when the connection and the answer both arrive. The streaming stick asks for addresses on its own.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection.', 2: 'Router lights: show the router output.', 3: 'Home Wi-Fi: the Wi-Fi in the house.',
          4: 'TV stick: the streaming stick on the TV.', 5: 'Ad blocker: the box on the bookshelf that answers address lookups for the house.',
          6: 'Outside DNS: the outside name server the box asks.', 7: 'Browser: opens a site once the connection and the address both arrive.', 8: 'Laptop: the family laptop.' },
        notes: ['Tip: the customer\'s guess is a lead, not a fact. Check what it would show before you replace the router.',
          'Symptom: one kind of traffic out, other traffic fine. Look at what only the failing traffic needs.'] } },
      { herring: 'Router' }),

    // 3. Two satellites from one main unit: the one that works clears everything they share.
    job('hn-mesh', [['Den TV', 'dim'], ['Kids tablet', 'steady']], { title: 'Den Wi-Fi crawls',
      story: 'Shows on the den TV stall and go blurry. The Kids tablet upstairs streams fine. I think the den node is defective.',
      parts: [p('supply', 0, 2, 'Modem'), p('buffer', 1, 2, 'Main unit', [0]), p('wire', 2, 1, 'Upstairs link', [1]), p('wire', 3, 1, 'Upstairs node', [2]),
        p('wire', 4, 1, 'Upstairs Wi-Fi', [3]), p('load', 5, 1, 'Kids tablet', [4]), p('wire', 2, 3, 'Den radio link', [1]), p('wire', 3, 3, 'Den node', [6]),
        p('wire', 4, 3, 'Den Wi-Fi', [7]), p('load', 5, 3, 'Den TV', [8])],
      modules: [], fault: [6, 'weak'],
      manual: {
        system: 'The modem feeds the main mesh unit by the front door. The main unit talks to each satellite, or node, over its own radio link, called the backhaul. Each satellite then serves the devices near it on its own Wi-Fi. The upstairs satellite and the den satellite are the same model, set up the same way.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Main unit: the main mesh unit, wired to the modem.', 2: 'Upstairs link: the radio link from the main unit to the upstairs node.',
          3: 'Upstairs node: the satellite in the bonus room.', 4: 'Upstairs Wi-Fi: the Wi-Fi the upstairs node serves.', 5: 'Kids tablet: a tablet upstairs.',
          6: 'Den radio link: the radio link from the main unit to the den node.', 7: 'Den node: the satellite in the den, behind the TV cabinet.',
          8: 'Den Wi-Fi: the Wi-Fi the den node serves.', 9: 'Den TV: the smart TV in the den.' },
        notes: ['Tip: when two matching paths come off one unit and one works, everything they share is good. Look only at what the slow one has to itself.',
          'Symptom: one satellite slow, the other fine. Causes: its radio link, the satellite, or its own Wi-Fi.'] } },
      { herring: 'Den node' }),

    // 4. The camera needs data and power together: the PC clears the data side up to the switch.
    job('hn-poe', [['Camera', 'dark'], ['Desk PC', 'steady']], { title: 'Porch camera offline',
      story: 'The porch camera has been offline in the app since the storm. The desk PC on the same switch works. The camera must be fried.',
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('wire', 2, 1, 'Switch', [1]), p('wire', 3, 0, 'PC cable', [2]),
        p('load', 4, 0, 'Desk PC', [3]), p('wire', 3, 1, 'Data cord', [2]), p('supply', 2, 3, 'Wall outlet'), p('wire', 3, 3, 'Power brick', [6]),
        p('and', 4, 2, 'Injector', [5, 7]), p('wire', 5, 2, 'Porch cable', [8]), p('load', 6, 2, 'Camera', [9])],
      modules: [], fault: [7, 'dead'],
      manual: {
        system: 'The modem and router feed the network switch under the desk. One switch port runs a cable to the desk PC, another a data cord to the injector. The injector also takes power from its brick, plugged into the wall. It puts the data and the power together on the long cable to the porch. The camera works only when both arrive.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection.', 2: 'Switch: the network switch under the desk.', 3: 'PC cable: switch to the desk PC.',
          4: 'Desk PC: the computer in the study.', 5: 'Data cord: switch to the injector.', 6: 'Wall outlet: the outlet under the desk.',
          7: 'Power brick: the plug-in power supply for the injector.', 8: 'Injector: puts data and power on one cable, only with both live.',
          9: 'Porch cable: the long cable out to the porch.', 10: 'Camera: the porch camera.' },
        notes: ['Tip: a part that needs two things stays off when either is missing. Check both before you replace it.',
          'Symptom: the camera offline, the PC on the same switch fine. Causes: anything between the switch and the camera, and its power.'] } },
      { herring: 'Camera' }),

    // 5. The gateway is a closed box: read what goes into it before you swap it.
    job('hn-splitter', [['Office laptop', 'dim'], ['TV box', 'steady']], { title: 'Slow internet in the office',
      story: 'The office laptop is slow on the internet. The TV box shows every channel clearly. We were told to get a new gateway.',
      parts: [p('supply', 0, 2, 'Street tap'), p('wire', 1, 2, 'Splitter', [0]), p('wire', 2, 1, 'TV leg', [1]), p('load', 3, 1, 'TV box', [2]),
        p('wire', 2, 3, 'Office coax', [1]), p('wire', 3, 3, 'Barrel joint', [4]), p('wire', 4, 3, 'Office jack', [5]), p('wire', 5, 3, 'Tuner', [6]),
        p('wire', 6, 3, 'Gateway Wi-Fi', [7]), p('load', 7, 3, 'Office laptop', [8])],
      modules: [{ id: 'gw', name: 'Gateway', line: 'The cable modem and Wi-Fi in one box on the office shelf. Swapping it costs four.', parts: [7, 8] }],
      fault: [5, 'weak'],
      manual: {
        system: 'The cable from the street tap comes into the basement, where a splitter feeds a leg to the TV box and a coax run up to the office. The office run has a coupler in the wall where two lengths of cable meet, and it ends at the wall plate by the shelf. The gateway plugs into the wall plate: its tuner turns the line into data, and its Wi-Fi serves the laptop. The gateway is a closed box, but you can check its Wi-Fi without opening it.',
        modules: { gw: 'Gateway: the tuner and the Wi-Fi. Test from outside: the gateway Wi-Fi. Swap cost: four.' },
        parts: { 0: 'Street tap: the cable company line at the street.', 1: 'Splitter: the splitter in the basement.', 2: 'TV leg: splitter to the TV box.',
          3: 'TV box: the cable TV box in the family room.', 4: 'Office coax: the coax run from the splitter up into the wall.',
          5: 'Barrel joint: a coupler in the wall that joins two lengths of the office run.', 6: 'Office jack: the wall plate in the office that the gateway plugs into.',
          7: 'Tuner: the cable modem part of the gateway.', 8: 'Gateway Wi-Fi: the Wi-Fi radio in the gateway.', 9: 'Office laptop: the laptop in the office.' },
        notes: ['Tip: a gateway is an expensive swap. Read what reaches the box first. If the line into it is poor, the box is not the problem.',
          'Symptom: the internet slow, the TV fine on the same line. A good TV picture proves everything up to the splitter.'] } },
      { herring: 'Gateway', decoy: 'gw' }),

    // 6. A long path to the reading: test the middle. The thing that measures can be the thing that is off.
    job('hn-speed', [['Speed result', 'dim'], ['Desk PC', 'steady']], { title: 'Speed test always low',
      story: 'The speed result on my phone is always low, but the desk PC is fast. We pay for the fast plan, so the modem must be the problem.',
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('wire', 2, 0, 'PC cable', [1]), p('load', 3, 0, 'Desk PC', [2]),
        p('wire', 2, 2, 'Wi-Fi radio', [1]), p('wire', 3, 2, 'Hall mesh', [4]), p('wire', 4, 2, 'Phone Wi-Fi', [5]), p('wire', 5, 2, 'Privacy app', [6]),
        p('sensor', 6, 2, 'Speed app', [7]), p('meter', 7, 2, 'Speed result', [8])],
      modules: [], fault: [8, 'drift'],
      manual: {
        system: 'The modem brings the internet in and the router shares it. The desk PC has a cable to the router. The phone reaches the router over Wi-Fi through the mesh point in the hall, and its privacy app passes all its traffic on. The speed test app measures what reaches it and shows a number on the screen.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection.', 2: 'PC cable: router to the desk PC.', 3: 'Desk PC: the computer upstairs.',
          4: 'Wi-Fi radio: the router Wi-Fi.', 5: 'Hall mesh: the mesh point in the hall.', 6: 'Phone Wi-Fi: the Wi-Fi in the phone.',
          7: 'Privacy app: the app that sends the phone traffic through a far server.', 8: 'Speed app: the speed test app on the phone. It reports the level it measures.',
          9: 'Speed result: the number the app shows.' },
        notes: ['Tip: on a long path with nothing to see along it, test near the middle. Each test rules out half of what is left.',
          'Symptom: the phone result slow, a wired PC fast. Causes: anything on the phone path, the measuring included.'] } },
      { herring: 'Modem' }),

    // 7. Turn on a second way out: if the work files come back, the home path is to blame.
    job('hn-vpn', [['Work files', 'dark'], ['Web pages', 'steady']], { title: 'Work VPN will not connect',
      story: 'Web pages open on the work laptop, but the VPN never connects and no work files open. Work says the VPN app needs a reinstall.',
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('wire', 2, 1, 'Home Wi-Fi', [1]), p('load', 3, 0, 'Web pages', [2]),
        p('wire', 3, 1, 'VPN setting', [2]), p('supply', 2, 3, 'Phone data'), p('switch', 3, 3, 'Hotspot', [5], { on: 0 }), p('or', 4, 2, 'Laptop uplink', [4, 6]),
        p('wire', 5, 2, 'VPN app', [7]), p('wire', 6, 2, 'Office link', [8], { b: 1 }), p('load', 7, 2, 'Work files', [9])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'The modem and the new router feed the home Wi-Fi, which carries the browsing. VPN traffic, the private link to work, crosses the router only through its passthrough setting. The phone hotspot is a second way out, off for now. The laptop uses whichever way out is better, and its VPN app builds the tunnel to the office over it.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: the new router.', 2: 'Home Wi-Fi: the Wi-Fi in the house.', 3: 'Web pages: ordinary browsing on the laptop.',
          4: 'VPN setting: the router setting that lets VPN traffic through.', 5: 'Phone data: the phone mobile data.', 6: 'Hotspot: the phone hotspot. It is off.',
          7: 'Laptop uplink: uses the better of the two ways out.', 8: 'VPN app: the VPN app on the laptop.',
          9: 'Office link: the tunnel across the internet to the office. Far away: testing it costs one extra test.', 10: 'Work files: the shared drive at work.' },
        notes: ['Tip: change one thing and watch what follows. A second way out that skips part of the path tells you which side the trouble is on.',
          'Symptom: browsing fine, the VPN never connects. Causes: anything on the VPN path, at home or beyond.'] } },
      { herring: 'VPN app' }),

    // 8. Walk the link checks out from the switch: fast at the panel, slow after one point.
    job('hn-gigabit', [['Office PC', 'dim'], ['Laptop', 'steady']], { title: 'Slow copies in the office',
      story: 'Copying files on the office PC is slow, while the laptop at the switch is fast. I think the network card in the PC is going.',
      parts: [p('supply', 0, 1, 'Router'), p('wire', 1, 1, 'Closet switch', [0]), p('wire', 2, 0, 'Laptop cord', [1]),
        p('load', 3, 0, 'Laptop', [2]), p('wire', 2, 2, 'Patch panel', [1]), p('wire', 3, 2, 'Wall run', [4], { b: 1 }), p('wire', 4, 2, 'Wall jack', [5]),
        p('wire', 5, 2, 'Desk cord', [6]), p('wire', 6, 2, 'Network card', [7]), p('load', 7, 2, 'Office PC', [8])],
      modules: [], fault: [6, 'weak'],
      manual: {
        system: 'The router feeds the closet switch. A cord from the switch serves the laptop, and another reaches the patch panel. From the panel a cable runs in the wall to the jack in the office. A desk cord joins the jack to the network card in the office PC.',
        modules: {},
        parts: { 0: 'Router: the home router, with the internet behind it.', 1: 'Closet switch: the network switch in the closet.', 2: 'Laptop cord: switch to the laptop.',
          3: 'Laptop: plugged in next to the switch.', 4: 'Patch panel: the panel in the closet where the wall cables end.',
          5: 'Wall run: the cable inside the wall. Buried: testing it costs one extra test.', 6: 'Wall jack: the network plate on the office wall.',
          7: 'Desk cord: jack to the PC.', 8: 'Network card: the network port on the PC.', 9: 'Office PC: the computer in the office.' },
        notes: ['Tip: walk the path in the order the traffic travels. The trouble sits between the last fast reading and the first slow one.',
          'Symptom: one wired PC slow, the laptop at the switch fast. Causes: anything between the switch and the PC.'] } },
      { herring: 'Network card' }),

    // 9. The TV buffer makes the movie look fine, so the TV clears nothing before it.
    job('hn-stream', [['Console', 'flickering'], ['Smart TV', 'steady'], ['Hall PC', 'steady']], { title: 'Games stutter, movies fine',
      story: 'Online games stutter on the console, while movies on the smart TV play fine and the hall PC is smooth. The console radio, its built-in Wi-Fi, must be going.',
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('wire', 2, 0, 'Hall cable', [1]), p('load', 3, 0, 'Hall PC', [2]),
        p('wire', 2, 2, 'Living Wi-Fi', [1]), p('filter', 3, 1, 'TV buffer', [4]), p('load', 4, 1, 'Smart TV', [5]), p('wire', 3, 3, 'Console link', [4]),
        p('wire', 4, 3, 'Console radio', [7]), p('load', 5, 3, 'Console', [8])],
      modules: [], fault: [4, 'noisy'],
      manual: {
        system: 'The modem and router feed a cable to the hall PC and the Wi-Fi in the living room. The smart TV and the console both join that Wi-Fi. The streaming app on the TV keeps a buffer: it loads ahead, which hides any jitter (small, uneven delays) at the same speed. The console has no buffer for games and shows what reaches it.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection.', 2: 'Hall cable: router to the hall PC.', 3: 'Hall PC: the desk PC in the hall.',
          4: 'Living Wi-Fi: the Wi-Fi channel that covers the living room, used by the TV and the console.', 5: 'TV buffer: the streaming app buffer, which smooths what it gets.', 6: 'Smart TV: the TV.',
          7: 'Console link: the console connection to that Wi-Fi, across the room.', 8: 'Console radio: the Wi-Fi radio inside the console.', 9: 'Console: the game console.' },
        notes: ['Tip: a buffer makes everything after it look smooth. A good picture there says nothing about what feeds it.',
          'Symptom table: games stutter, movies play fine, a wired PC fine. Causes: anything on the console path that the wired PC does not use.'] } },
      { herring: 'Console radio' }),

    // 10. Everything on the switch crawls; the one swamping it is a port nobody is using.
    job('hn-loop', [['Office PC', 'dim'], ['Den TV', 'dim'], ['Phone', 'steady']], { title: 'Whole house crawls',
      story: 'The office PC and the den TV crawl, but the phone on Wi-Fi is fast. The main switch in the closet must be wearing out.',
      parts: [p('supply', 0, 2, 'Modem'), p('buffer', 1, 2, 'Router', [0]), p('wire', 2, 0, 'Phone Wi-Fi', [1]), p('load', 3, 0, 'Phone', [2]),
        p('wire', 2, 2, 'Uplink', [1]), p('wire', 3, 2, 'Main switch', [4]), p('wire', 4, 1, 'Office run', [5]), p('load', 5, 1, 'Office PC', [6]),
        p('wire', 4, 2, 'Den run', [5]), p('load', 5, 2, 'Den TV', [8]), p('wire', 4, 3, 'Playroom port', [5]), p('switch', 5, 3, 'Console power', [10], { on: 0 }),
        p('load', 6, 3, 'Console', [11]), p('wire', 4, 4, 'Printer port', [5]), p('switch', 5, 4, 'Printer power', [13], { on: 0 }), p('load', 6, 4, 'Printer', [14]),
        p('wire', 4, 5, 'Garage port', [5]), p('switch', 5, 5, 'Garage hub', [16], { on: 0 }), p('load', 6, 5, 'Garage PC', [17])],
      modules: [], fault: [10, 'short'],
      manual: {
        system: 'The router serves the phone on Wi-Fi and feeds the main switch in the hall closet through an uplink cable. The switch shares its traffic among all its ports. The office and den runs carry the PC and the TV. The playroom, printer and garage ports serve devices that are turned off. Anything on a port that takes far more than its share leaves less for every other port.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection.', 2: 'Phone Wi-Fi: the router Wi-Fi.', 3: 'Phone: a phone on Wi-Fi.',
          4: 'Uplink: router to the main switch.', 5: 'Main switch: the switch in the hall closet, shared by every port.', 6: 'Office run: the cable to the office.',
          7: 'Office PC: the computer in the office.', 8: 'Den run: the cable to the den.', 9: 'Den TV: the TV in the den.',
          10: 'Playroom port: the switch port and cable to the playroom.', 11: 'Console power: turns on the game console. It is off.', 12: 'Console: the game console.',
          13: 'Printer port: the switch port and cable to the printer.', 14: 'Printer power: turns on the printer. It is off.', 15: 'Printer: the printer.',
          16: 'Garage port: the switch port and cable to the garage.', 17: 'Garage hub: the small network switch in the garage. It is off.', 18: 'Garage PC: the computer in the garage.' },
        notes: ['Tip: when everything on a shared switch suffers, the switch may be fine. Something on one of its ports can be swamping the rest.',
          'Symptom table: every wired room slow, Wi-Fi fast. Causes: the uplink, the switch, or anything on its ports.'] } },
      { herring: 'Main switch' }),

    // 11. The new access point acts up just like the old one: something before it pushes it past its limit.
    job('hn-multicast', [['Office laptop', 'flickering'], ['Desk PC', 'steady']], { title: 'New access point, same drops',
      story: 'The office laptop on Wi-Fi keeps cutting out. The desk PC on a cable is fine. A new access point went up last month, and it does the same.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('wire', 2, 0, 'Desk cable', [1]), p('load', 3, 0, 'Desk PC', [2]),
        p('wire', 2, 2, 'Core switch', [1]), p('limit', 3, 2, 'Access point', [4]), p('buffer', 4, 2, 'AP radio', [5]), p('wire', 5, 2, 'Office Wi-Fi', [6]),
        p('load', 7, 2, 'Office laptop', [9]), p('wire', 6, 2, 'Laptop radio', [7]), p('buffer', 3, 3, 'Recorder port', [4]), p('load', 4, 3, 'Recorder', [10])],
      modules: [], fault: [4, 'high'], kills: [{ p: 5 }],
      manual: {
        system: 'The router feeds the desk PC by cable and the closet switch. The switch serves the camera recorder on one port and the access point on the office ceiling on another. The recorder takes only its own traffic, at its normal rate. The access point passes traffic on while it stays within its limit; past that it keeps cutting in and out. Its radio sends on whatever it gets at its own normal rate, gaps and all, over the office Wi-Fi to the radio in the laptop.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection.', 2: 'Desk cable: router to the desk PC.', 3: 'Desk PC: the wired computer.',
          4: 'Core switch: the switch in the closet, with the recorder and the access point on its ports.', 5: 'Access point: the unit on the office ceiling, new last month, with a limit of normal traffic.',
          6: 'AP radio: the radio in the access point, which sends at its own normal rate.', 7: 'Office Wi-Fi: the Wi-Fi in the office.', 8: 'Office laptop: the laptop in the office.',
          9: 'Laptop radio: the Wi-Fi radio inside the laptop.', 10: 'Recorder port: the network port on the recorder, which takes its own traffic at its normal rate, gaps and all.',
          11: 'Recorder: the box in the closet that records the four cameras.' },
        notes: ['Tip: when a new part acts up the same way as the old one, it may be doing its job. Find what is pushing it past its limit.',
          'Symptom table: Wi-Fi keeps cutting out, wired fine. Causes: the access point, the Wi-Fi or the radios on either side of it, or too much traffic reaching it.'] } },
      { herring: 'Access point' }),

    // 12. The quick link check reads normal and the online light says online: only watching the traffic shows the gaps.
    job('hn-modem', [['Laptop', 'flickering'], ['Online light', 'steady']], { title: 'Internet drops every evening',
      story: 'Every evening the internet on the laptop cuts in and out. The online light on the modem never goes off. I think the office Wi-Fi is the problem.',
      parts: [p('supply', 0, 1, 'Street tap'), p('wire', 1, 1, 'Drop line', [0], { b: 1 }), p('wire', 2, 1, 'Ground block', [1]), p('wire', 3, 1, 'House coax', [2]),
        p('buffer', 4, 1, 'Modem', [3]), p('sensor', 5, 0, 'Sign-on', [4]), p('meter', 6, 0, 'Online light', [5]), p('buffer', 5, 1, 'Router', [4]),
        p('wire', 6, 1, 'Office Wi-Fi', [7]), p('load', 7, 1, 'Laptop', [8])],
      modules: [], fault: [2, 'gappy'],
      manual: {
        system: 'The cable line runs from the street tap to the side wall, through a metal block that grounds it, and in on the house coax to the modem. The modem brings what it gets to full speed, gaps and all, and so does the router after it. The online light comes on while the modem is signed on, and shows only how much gets through, not whether it is steady. The router serves the laptop over the office Wi-Fi.',
        modules: {},
        parts: { 0: 'Street tap: the cable company line at the street.', 1: 'Drop line: the outdoor line from the street. Buried: testing it costs one extra test.',
          2: 'Ground block: the metal block on the side wall where the outdoor line joins the house coax.', 3: 'House coax: the cable inside to the modem.',
          4: 'Modem: the cable modem, a year old.', 5: 'Sign-on: the modem checking that it is online. It reports how much gets through, but not any gaps.',
          6: 'Online light: the light on the modem.', 7: 'Router: shares the connection.', 8: 'Office Wi-Fi: the router Wi-Fi in the office.', 9: 'Laptop: the laptop in the office.' },
        notes: ['Tip: when the amount is right and the traffic still cuts out, a quick check says nothing. Watch the traffic over time, point by point.',
          'Symptom: the internet cuts in and out, the online light steady. Causes: anything on the line, the modem, the router or the Wi-Fi.'] } },
      { herring: 'Office Wi-Fi' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
