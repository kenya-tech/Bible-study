// Catholic prayers for the Prayers page, with search.
const P = (title, ...paragraphs) => ({ title, text: paragraphs });

const OUR_FATHER = "Our Father, who art in heaven, hallowed be thy name; thy kingdom come; thy will be done on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses, as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.";
const HAIL_MARY = "Hail Mary, full of grace, the Lord is with thee. Blessed art thou among women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.";
const GLORY_BE = "Glory be to the Father, and to the Son, and to the Holy Spirit, as it was in the beginning, is now, and ever shall be, world without end. Amen.";
const CREED = "I believe in God, the Father almighty, Creator of heaven and earth; and in Jesus Christ, his only Son, our Lord; who was conceived by the Holy Spirit, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died and was buried. He descended into hell; the third day he rose again from the dead; he ascended into heaven, and is seated at the right hand of God the Father almighty; from thence he shall come to judge the living and the dead. I believe in the Holy Spirit, the holy Catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and life everlasting. Amen.";
const HOLY_QUEEN = "Hail, holy Queen, Mother of mercy, our life, our sweetness and our hope. To thee do we cry, poor banished children of Eve. To thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious advocate, thine eyes of mercy toward us, and after this our exile, show unto us the blessed fruit of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary. Pray for us, O holy Mother of God, that we may be made worthy of the promises of Christ.";

const MYSTERIES = [
  { name: "Joyful Mysteries", days: [1, 6], when: "Monday and Saturday", list: [
    "The Annunciation (Luke 1:26-38)", "The Visitation (Luke 1:39-56)", "The Birth of Jesus (Luke 2:1-20)",
    "The Presentation in the Temple (Luke 2:22-38)", "The Finding of Jesus in the Temple (Luke 2:41-52)"] },
  { name: "Luminous Mysteries", days: [4], when: "Thursday", list: [
    "The Baptism of Jesus (Matthew 3:13-17)", "The Wedding at Cana (John 2:1-11)",
    "The Proclamation of the Kingdom (Mark 1:14-15)", "The Transfiguration (Matthew 17:1-8)",
    "The Institution of the Eucharist (Luke 22:14-20)"] },
  { name: "Sorrowful Mysteries", days: [2, 5], when: "Tuesday and Friday", list: [
    "The Agony in the Garden (Luke 22:39-46)", "The Scourging at the Pillar (John 19:1)",
    "The Crowning with Thorns (Matthew 27:27-31)", "The Carrying of the Cross (John 19:17)",
    "The Crucifixion (Luke 23:33-46)"] },
  { name: "Glorious Mysteries", days: [3, 0], when: "Wednesday and Sunday", list: [
    "The Resurrection (Matthew 28:1-10)", "The Ascension (Acts 1:6-11)", "The Descent of the Holy Spirit (Acts 2:1-4)",
    "The Assumption of Mary", "The Coronation of Mary (Revelation 12:1)"] }
];

const today = new Date().getDay();
const todays = MYSTERIES.find(m => m.days.includes(today));

const ROSARY = {
  title: "The Holy Rosary", long: true, sections: [
    ["Today", `${todays.name} are prayed today.`],
    ["How to pray it",
      "1. Make the Sign of the Cross and pray the Apostles' Creed.",
      "2. Pray one Our Father, three Hail Marys (for faith, hope and charity) and one Glory Be.",
      "3. For each of the five mysteries: announce it, pray one Our Father, ten Hail Marys, one Glory Be and the Fatima Prayer.",
      "4. End with the Hail, Holy Queen and the closing prayer."],
    ["Apostles' Creed", CREED], ["Our Father", OUR_FATHER], ["Hail Mary", HAIL_MARY], ["Glory Be", GLORY_BE],
    ["Fatima Prayer", "O my Jesus, forgive us our sins, save us from the fires of hell, lead all souls to heaven, especially those in most need of thy mercy."],
    ...MYSTERIES.map(m => [`${m.name} (${m.when})`, ...m.list.map((x, i) => `${i + 1}. ${x}`)]),
    ["Hail, Holy Queen", HOLY_QUEEN],
    ["Closing prayer", "O God, whose only-begotten Son, by his life, death and resurrection, has purchased for us the rewards of eternal life, grant, we beseech thee, that meditating upon these mysteries of the most holy Rosary of the Blessed Virgin Mary, we may imitate what they contain and obtain what they promise, through the same Christ our Lord. Amen."]
  ]
};

const STATIONS = [
  ["Jesus is condemned to death", "Matthew 27:22-26", "Lord, give me courage to stand for what is true, even when the crowd does not."],
  ["Jesus takes up his cross", "John 19:17", "Help me to accept today's duties without complaint."],
  ["Jesus falls the first time", "", "When I fail, give me the humility to rise again."],
  ["Jesus meets his mother", "Luke 2:34-35", "Bless our mothers, and all who suffer with someone they love."],
  ["Simon of Cyrene helps Jesus carry the cross", "Luke 23:26", "Make me willing to share another person's load."],
  ["Veronica wipes the face of Jesus", "", "Let me notice who needs a small kindness today."],
  ["Jesus falls the second time", "", "Strengthen those who are worn out and tempted to give up."],
  ["Jesus meets the women of Jerusalem", "Luke 23:27-31", "Give me true sorrow for my sins and compassion for others."],
  ["Jesus falls the third time", "", "Stay with those who feel they cannot go on."],
  ["Jesus is stripped of his garments", "John 19:23-24", "Teach me to respect the dignity of every person."],
  ["Jesus is nailed to the cross", "Luke 23:33-34", "Help me to forgive as you forgave."],
  ["Jesus dies on the cross", "Luke 23:44-46", "Into your hands, Lord, I place my life. (Pause in silence.)"],
  ["Jesus is taken down from the cross", "John 19:38-40", "Comfort all who mourn."],
  ["Jesus is laid in the tomb", "Matthew 27:59-61", "Keep my hope alive as I wait for the Resurrection."]
];

const WAY = {
  title: "Way of the Cross (Stations of the Cross)", long: true, sections: [
    ["Opening prayer", "Lord Jesus, we walk with you on the way to Calvary. Open our hearts to your love, make us sorry for our sins, and help us to follow you. Amen."],
    ["At each station",
      "Leader: We adore you, O Christ, and we bless you.",
      "All: Because by your holy cross you have redeemed the world.",
      "Read the station, pause, then pray one Our Father, Hail Mary and Glory Be."],
    ...STATIONS.map(([name, ref, prayer], i) =>
      [`${i + 1}. ${name}`, ...(ref ? [`Reading: ${ref}`] : []), prayer]),
    ["Closing prayer", "Lord Jesus, by your cross and resurrection you have set us free. May we carry our crosses with faith and share one day in your glory. Amen."]
  ]
};

const PRAYERS = [
  ROSARY, WAY,
  P("Sign of the Cross", "In the name of the Father, and of the Son, and of the Holy Spirit. Amen."),
  P("Our Father", OUR_FATHER), P("Hail Mary", HAIL_MARY), P("Glory Be", GLORY_BE), P("Apostles' Creed", CREED),
  P("Hail, Holy Queen", HOLY_QUEEN),
  P("Memorare", "Remember, O most gracious Virgin Mary, that never was it known that anyone who fled to thy protection, implored thy help, or sought thy intercession was left unaided. Inspired by this confidence, I fly unto thee, O Virgin of virgins, my Mother. To thee do I come, before thee I stand, sinful and sorrowful. O Mother of the Word Incarnate, despise not my petitions, but in thy mercy hear and answer me. Amen."),
  P("The Angelus",
    "V. The Angel of the Lord declared unto Mary. R. And she conceived of the Holy Spirit. Hail Mary…",
    "V. Behold the handmaid of the Lord. R. Be it done unto me according to thy word. Hail Mary…",
    "V. And the Word was made flesh. R. And dwelt among us. Hail Mary…",
    "V. Pray for us, O holy Mother of God. R. That we may be made worthy of the promises of Christ.",
    "Let us pray. Pour forth, we beseech thee, O Lord, thy grace into our hearts, that we, to whom the Incarnation of Christ thy Son was made known by the message of an angel, may by his Passion and Cross be brought to the glory of his Resurrection, through the same Christ our Lord. Amen."),
  P("Regina Caeli (Easter season)", "Queen of Heaven, rejoice, alleluia. For he whom thou didst merit to bear, alleluia, has risen as he said, alleluia. Pray for us to God, alleluia."),
  P("Act of Contrition", "O my God, I am heartily sorry for having offended thee, and I detest all my sins because of thy just punishments, but most of all because they offend thee, my God, who art all good and deserving of all my love. I firmly resolve, with the help of thy grace, to sin no more and to avoid the near occasions of sin. Amen."),
  P("Act of Faith", "O my God, I firmly believe that thou art one God in three divine Persons, Father, Son and Holy Spirit. I believe that thy divine Son became man and died for our sins, and that he will come to judge the living and the dead. I believe these and all the truths which the holy Catholic Church teaches, because thou hast revealed them, who canst neither deceive nor be deceived. Amen."),
  P("Act of Hope", "O my God, relying on thy almighty power and infinite mercy and promises, I hope to obtain pardon of my sins, the help of thy grace and life everlasting, through the merits of Jesus Christ, my Lord and Redeemer. Amen."),
  P("Act of Love", "O my God, I love thee above all things, with my whole heart and soul, because thou art all good and worthy of all love. I love my neighbour as myself for the love of thee. I forgive all who have injured me, and ask pardon of all whom I have injured. Amen."),
  P("Come, Holy Spirit", "Come, Holy Spirit, fill the hearts of thy faithful and kindle in them the fire of thy love. Send forth thy Spirit and they shall be created, and thou shalt renew the face of the earth."),
  P("Guardian Angel", "Angel of God, my guardian dear, to whom God's love commits me here, ever this day be at my side, to light and guard, to rule and guide. Amen."),
  P("St. Michael the Archangel", "St. Michael the Archangel, defend us in battle. Be our protection against the wickedness and snares of the devil. May God rebuke him, we humbly pray; and do thou, O Prince of the heavenly host, by the power of God, cast into hell Satan and all the evil spirits who prowl about the world seeking the ruin of souls. Amen."),
  P("Anima Christi", "Soul of Christ, sanctify me. Body of Christ, save me. Blood of Christ, inebriate me. Water from the side of Christ, wash me. Passion of Christ, strengthen me. O good Jesus, hear me. Within thy wounds hide me. Suffer me not to be separated from thee. From the malicious enemy defend me. In the hour of my death call me, and bid me come unto thee, that with thy saints I may praise thee for ever and ever. Amen."),
  P("Divine Mercy Chaplet",
    "On rosary beads, begin with the Our Father, Hail Mary and Apostles' Creed.",
    "On each large bead: Eternal Father, I offer you the Body and Blood, Soul and Divinity of your dearly beloved Son, our Lord Jesus Christ, in atonement for our sins and those of the whole world.",
    "On each small bead: For the sake of his sorrowful Passion, have mercy on us and on the whole world.",
    "End three times: Holy God, Holy Mighty One, Holy Immortal One, have mercy on us and on the whole world."),
  P("Grace before meals", "Bless us, O Lord, and these thy gifts, which we are about to receive from thy bounty, through Christ our Lord. Amen."),
  P("Grace after meals", "We give thee thanks, almighty God, for all thy benefits, who livest and reignest for ever and ever. Amen."),
  P("Prayer for the departed", "Eternal rest grant unto them, O Lord, and let perpetual light shine upon them. May they rest in peace. Amen.")
];

const node = (tag, text = "", cls = "") => {
  const n = document.createElement(tag);
  n.textContent = text;
  if (cls) n.className = cls;
  return n;
};

const grid = document.querySelector("#prayers .prayer-grid");
const searchBox = document.getElementById("prayer-search");
const empty = document.getElementById("prayer-empty");

const cards = PRAYERS.map(prayer => {
  const card = node("article", "", "prayer-card" + (prayer.long ? " prayer-long" : ""));
  const details = node("details");
  const summary = node("summary");
  summary.append(node("h3", prayer.title));
  details.append(summary);
  const parts = [];
  (prayer.sections || [["", ...prayer.text]]).forEach(([heading, ...lines]) => {
    const part = node("div", "", "prayer-part");
    if (heading) part.append(node("h4", heading));
    lines.forEach(line => part.append(node("p", line)));
    parts.push(part);
    details.append(part);
  });
  card.append(details);
  grid.append(card);
  const words = (prayer.title + " " + card.textContent).toLowerCase();
  return { card, details, words };
});

searchBox.addEventListener("input", () => {
  const terms = searchBox.value.toLowerCase().split(/\s+/).filter(Boolean);
  let found = 0;
  cards.forEach(({ card, words }) => {
    card.hidden = !terms.every(t => words.includes(t));
    if (!card.hidden) found++;
  });
  empty.hidden = found > 0;
});
