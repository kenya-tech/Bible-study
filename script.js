
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

// ======================================================
// 1. FIREBASE CONFIGURATION
// ======================================================

const firebaseConfig = {
  apiKey: "AIzaSyDAm9gekwQUIeJ51sX9QraOEejHBJc6Xf4",
  authDomain: "bible-study-2440c.firebaseapp.com",
  projectId: "bible-study-2440c",
  storageBucket: "bible-study-2440c.firebasestorage.app",
  messagingSenderId: "856615640461",
  appId: "1:856615640461:web:b792dd2867a71f12a731c4",
  measurementId: "G-D5D1178QMV"
};

const ADMIN_UID = "XI74ZBUYJPY9mUNNRRta37euib92";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ======================================================
// 2. BIBLE STUDY GROUPS
// ======================================================

const GROUPS = {
  "charles-lwanga": {
    name: "St. Charles Lwanga",
    countId: "count-charles-lwanga",
    icon: "cross"
  },
  "st-williams": {
    name: "St. Williams",
    countId: "count-st-williams",
    icon: "bird"
  },
  "st-camillas": {
    name: "St. Camillas",
    countId: "count-st-camillas",
    icon: "book-open"
  },
  "mathias-mulumba": {
    name: "St. Mathias Mulumba",
    countId: "count-mathias-mulumba",
    icon: "hand-heart"
  },
  "st-vincent": {
    name: "St. Vincent",
    countId: "count-st-vincent",
    icon: "sparkles"
  }
};

// ======================================================
// 3. APPLICATION STATE AND HELPERS
// ======================================================

const $ = id => document.getElementById(id);

let currentUser = null;
let signingOut = false;
let currentMember = null;
let unsubscribeChat = null;
let unsubscribeGroupCounts = null;
let unsubscribeStudyContent = null;
let replyToMessage = null;
let registrationInProgress = false;
let profileLoadVersion = 0;
let chatTouchStartX = null;

const membershipForms = $("membership-forms");
const membershipForm = $("membership-form");
const loginForm = $("membership-login-form");
const membershipStatus = $("membership-status");
const membershipMessage = $("membership-message");
const loginMessage = $("membership-login-message");
const memberGroupsContent = $("member-groups-content");
const chatJoinPanel = $("chat-join-panel");
const chatRoom = $("chat-room");
const chatMessages = $("chat-messages");

function showMessage(element, message, type = "info") {
  if (!element) return;
  element.textContent = message;
  element.dataset.type = type;
}

function show(element) {
  if (element) element.hidden = false;
}

function hide(element) {
  if (element) element.hidden = true;
}

function setLoading(button, loading, loadingText = "Please wait…") {
  if (!button) return;

  if (loading) {
    if (!button.disabled) {
      // Keep innerHTML so button icons survive the loading state.
      button.dataset.originalHtml = button.innerHTML;
    }
    button.disabled = true;
    button.textContent = loadingText;
  } else {
    button.disabled = false;
    if (button.dataset.originalHtml) {
      button.innerHTML = button.dataset.originalHtml;
      delete button.dataset.originalHtml;
    }
  }
}

function firstExistingId(...ids) {
  return ids.map(id => $(id)).find(Boolean) || null;
}

function getFieldValue(...ids) {
  return firstExistingId(...ids)?.value.trim() || "";
}

function setFieldValue(value, ...ids) {
  const field = firstExistingId(...ids);
  if (field) field.value = value;
}

function chatField(...ids) {
  return firstExistingId(...ids);
}

function normalizePhoneNumber(value) {
  let digits = String(value || "").replace(/\D/g, "");

  if (digits.startsWith("0")) {
    digits = "254" + digits.slice(1);
  } else if (digits.startsWith("7") || digits.startsWith("1")) {
    digits = "254" + digits;
  }

  return /^254[17]\d{8}$/.test(digits) ? digits : null;
}

function phoneToEmail(phoneDigits) {
  return `${phoneDigits}@members.stmonicalk3c.invalid`;
}

function authError(error) {
  const messages = {
    "auth/email-already-in-use":
      "An account already exists with this phone number. Please log in.",
    "auth/invalid-email":
      "The account details are invalid.",
    "auth/weak-password":
      "Your password must contain at least 6 characters.",
    "auth/invalid-credential":
      "Incorrect phone number or password.",
    "auth/user-not-found":
      "No account was found. Please register first.",
    "auth/wrong-password":
      "Incorrect phone number or password.",
    "auth/too-many-requests":
      "Too many attempts. Please wait and try again.",
    "auth/network-request-failed":
      "Network error. Check your internet connection.",
    "auth/operation-not-allowed":
      "Email/password sign-in is not enabled in Firebase."
  };

  return messages[error?.code] ||
    "Something went wrong. Check your connection and try again.";
}

function isAdmin() {
  return Boolean(currentUser && currentUser.uid === ADMIN_UID);
}

function isMember() {
  return Boolean(currentUser && currentMember);
}

// ======================================================
// 4. MEMBERSHIP SCREEN
// ======================================================

function showMembershipChoice() {
  hide($("gate-enter"));
  showLoginForm();
}

function pickForm(register) {
  show(membershipForms);
  hide(membershipStatus);
  if (register) { show(membershipForm); hide(loginForm); }
  else { hide(membershipForm); show(loginForm); }
  $("switch-to-login-btn")?.setAttribute("aria-selected", String(!register));
  $("switch-to-register-btn")?.setAttribute("aria-selected", String(register));
  showMessage(register ? membershipMessage : loginMessage, "");
}

function showRegistrationForm() { pickForm(true); }
function showLoginForm() { pickForm(false); }

$("switch-to-login-btn")?.addEventListener("click", showLoginForm);
$("switch-to-register-btn")?.addEventListener("click", showRegistrationForm);

// show or hide the password while typing
document.querySelectorAll("[data-reveal]").forEach(button => {
  button.addEventListener("click", () => {
    const field = $(button.dataset.reveal);
    const showing = field.type === "text";
    field.type = showing ? "password" : "text";
    button.setAttribute("aria-label", showing ? "Show password" : "Hide password");
    button.classList.toggle("on", !showing);
  });
});

// someone who has just typed their details goes straight in
let justSignedIn = false;
[membershipForm, loginForm].forEach(form => form?.addEventListener("submit", () => { justSignedIn = true; }));

// ======================================================
// 5. NAVIGATION (one HTML file per section)
// ======================================================

const ROUTES = {
  home: "home.html", bible: "bible.html", story: "study.html", questions: "study.html#questions",
  prayers: "prayers.html", "public-chat": "chat.html", membership: "account.html", give: "support.html"
};
const page = document.body.dataset.page;
const isProtected = document.body.hasAttribute("data-protected");
const AUTH_HINT_KEY = "stmonica-signed-in";
const PROFILE_KEY = "stmonica-member"; // remembered so pages open without waiting (and offline)

// Where to go after signing in: only our own pages are accepted.
const wanted = new URLSearchParams(window.location.search).get("next") || "";
const next = /^(home|bible|study|reflections|prayers|community|chat|support|account)\.html(\?testgiving)?(#[a-z-]*)?$/.test(wanted) ? wanted : "";

// Remove the loading splash and remember whether a session exists.
function markAuthReady(signedIn) {
  try {
    if (signedIn) {
      localStorage.setItem(AUTH_HINT_KEY, "1");
    } else {
      localStorage.removeItem(AUTH_HINT_KEY);
      localStorage.removeItem(PROFILE_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode); the splash is optional.
  }
  document.documentElement.classList.remove("auth-pending");
}

function showSection(sectionId) {
  window.location.href = ROUTES[sectionId] || "home.html";
}
window.showSection = showSection;

function goToSignIn() {
  const here = window.location.pathname.split("/").pop() + window.location.search + window.location.hash;
  window.location.replace(signingOut ? "index.html" : `index.html?next=${encodeURIComponent(here)}`);
}

function savedMember() {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY)); } catch { return null; }
}

// ======================================================
// 6. REGISTER A MEMBER
// ======================================================

async function registerMember(event) {
  event.preventDefault();

  const fullName = $("member-full-name")?.value.trim() || "";
  const phoneNumber = normalizePhoneNumber($("member-phone")?.value);
  const password = $("member-password")?.value || "";
  const groupId = $("member-group")?.value || "";

  if (fullName.length < 2 || fullName.length > 80) {
    showMessage(membershipMessage, "Enter your full name.", "error");
    return;
  }

  if (!phoneNumber) {
    showMessage(
      membershipMessage,
      "Enter a valid Kenyan phone number, e.g. 0712345678.",
      "error"
    );
    return;
  }

  if (password.length < 6) {
    showMessage(
      membershipMessage,
      "Your password must contain at least 6 characters.",
      "error"
    );
    return;
  }

  if (!GROUPS[groupId]) {
    showMessage(
      membershipMessage,
      "Please select a Bible study group.",
      "error"
    );
    return;
  }

  registrationInProgress = true;
  setLoading($("membership-submit"), true, "Creating account…");
  showMessage(membershipMessage, "Creating your account…");

  let createdUser = null;

  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      phoneToEmail(phoneNumber),
      password
    );

    createdUser = credential.user;

    const batch = writeBatch(db);

    batch.set(doc(db, "members", createdUser.uid), {
      fullName,
      phoneNumber,
      groupId,
      createdAt: serverTimestamp()
    });

    batch.set(doc(db, "groupMemberships", createdUser.uid), {
      groupId,
      joinedAt: serverTimestamp()
    });

    await batch.commit();

    currentUser = createdUser;
    currentMember = { fullName, phoneNumber, groupId };

    $("member-password").value = "";

    await displayMemberScreen(createdUser, currentMember);
  } catch (error) {
    console.error("Registration error:", error);
    showMessage(membershipMessage, authError(error), "error");

    if (createdUser) {
      try {
        await signOut(auth);
      } catch (signOutError) {
        console.error("Sign-out after registration failure:", signOutError);
      }
    }
  } finally {
    registrationInProgress = false;
    setLoading($("membership-submit"), false);
  }
}

membershipForm?.addEventListener("submit", registerMember);

// ======================================================
// 7. LOG IN A MEMBER
// ======================================================

async function loginMember(event) {
  event.preventDefault();

  const phoneNumber = normalizePhoneNumber(
    $("login-member-phone")?.value
  );
  const password = $("login-member-password")?.value || "";

  if (!phoneNumber) {
    showMessage(
      loginMessage,
      "Enter the Kenyan phone number you used to register.",
      "error"
    );
    return;
  }

  if (!password) {
    showMessage(loginMessage, "Enter your password.", "error");
    return;
  }

  setLoading($("membership-login-submit"), true, "Signing in…");
  showMessage(loginMessage, "Checking your account…");

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      phoneToEmail(phoneNumber),
      password
    );

    const profile = await getDoc(
      doc(db, "members", credential.user.uid)
    );

    if (!profile.exists() && credential.user.uid !== ADMIN_UID) {
      await signOut(auth);

      showMessage(
        loginMessage,
        "Your member profile could not be found. Please contact the Bible study leadership.",
        "error"
      );
      return;
    }

    currentUser = credential.user;
    currentMember = profile.exists()
      ? profile.data()
      : { fullName: "Administrator", groupId: "" };

    $("login-member-password").value = "";

    await displayMemberScreen(currentUser, currentMember);
  } catch (error) {
    console.error("Login error:", error);
    showMessage(loginMessage, authError(error), "error");
  } finally {
    setLoading($("membership-login-submit"), false);
  }
}

loginForm?.addEventListener("submit", loginMember);

// ======================================================
// 8. MEMBER DASHBOARD AND ADMIN VISIBILITY
// ======================================================

// ======================================================
// PROFILE PAGE
// ======================================================

function initialsFor(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "M";
  const first = parts[0][0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

function formatMemberSince(member) {
  const date = member?.createdAt?.toDate?.();
  if (!date) return "";
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function renderProfile(member) {
  const dashboard = $("member-dashboard");
  if (!dashboard) return;

  const name = member.fullName || (isAdmin() ? "Administrator" : "Member");
  const group = GROUPS[member.groupId];
  const since = formatMemberSince(member);

  $("profile-avatar").textContent = initialsFor(name);
  $("dashboard-member-name").textContent = name;
  $("dashboard-group-name").textContent = group
    ? group.name
    : isAdmin() ? "Administrator account" : "No group selected";
  $("profile-group-title").textContent = group ? group.name : "No group yet";
  $("profile-role").textContent = isAdmin() ? "Administrator" : "Member";

  const sinceChip = $("profile-since");
  sinceChip.hidden = !since;
  sinceChip.querySelector("span").textContent = since ? `Member since ${since}` : "";

  const groupIcon = $("profile-group-icon");
  groupIcon.innerHTML = `<i data-lucide="${group ? group.icon : "users"}"></i>`;

  // Highlight the member's own group in the community grid
  document.querySelectorAll("#member-groups-content .group-card").forEach(card => {
    card.classList.toggle("is-mine", card.dataset.group === member.groupId);
  });

  syncProfileGroupCount(member.groupId);
  show(dashboard);
}

// Mirror the live member count of the user's group onto the profile card.
let profileCountObserver = null;

function syncProfileGroupCount(groupId) {
  const target = $("profile-group-count");
  const source = GROUPS[groupId] ? $(GROUPS[groupId].countId) : null;

  profileCountObserver?.disconnect();
  if (!target) return;

  if (!source) {
    target.textContent = "Choose a group to join";
    return;
  }

  const update = () => {
    const count = source.textContent.replace(/[^0-9]/g, "");
    target.textContent = count
      ? `${count} member${count === "1" ? "" : "s"}`
      : "Members loading…";
  };

  update();
  profileCountObserver = new MutationObserver(update);
  profileCountObserver.observe(source, { childList: true, characterData: true, subtree: true });
}

$("member-logout-btn")?.addEventListener("click", async () => {
  try {
    signingOut = true;
    await signOut(auth);
  } catch (error) {
    signingOut = false;
    console.error("Sign-out error:", error);
    alert("Unable to sign out. Please try again.");
  }
});

async function displayMemberScreen(user, member) {
  if (!user || user.isAnonymous || !member) return;

  currentUser = user;
  currentMember = member;

  renderProfile(member);
  hide(membershipStatus);

  hide(membershipForms);
  hide(membershipForm);
  hide(loginForm);

  if (memberGroupsContent) show(memberGroupsContent);

  document.body.classList.remove("auth-locked");
  if (page === "account") show($("member-groups-content"));

  // IMPORTANT: the editor's actual ID in index.html is admin-editor.
  const adminEditor = $("admin-editor");

  if (isAdmin()) {
    show(adminEditor);
    await loadAdminContent();
  } else {
    hide(adminEditor);
  }

  startGroupCountListener();
  startStudyContentListener();

  try {
    const { fullName = "", groupId = "" } = member;
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ uid: user.uid, fullName, groupId }));
  } catch {}
  markAuthReady(true);

  if (page === "gate" && (next || justSignedIn)) {
    window.location.replace(next || "home.html");
    return;
  }

  document.querySelectorAll("[data-first-name]").forEach(el => {
    const first = (member.fullName || "").trim().split(/\s+/)[0];
    el.textContent = first ? `, ${first}` : "";
  });
  show($("gate-enter"));
  if (page === "chat") prepareChat();
}

// ======================================================
// 9. FIREBASE AUTHENTICATION STATE
// ======================================================

onAuthStateChanged(auth, async user => {
  currentUser = user;
  const thisCheck = ++profileLoadVersion;

  if (!user) {
    currentMember = null;

    if (unsubscribeChat) {
      unsubscribeChat();
      unsubscribeChat = null;
    }

    if (unsubscribeGroupCounts) {
      unsubscribeGroupCounts();
      unsubscribeGroupCounts = null;
    }

    if (unsubscribeStudyContent) {
      unsubscribeStudyContent();
      unsubscribeStudyContent = null;
    }

    hide(chatRoom);
    show(chatJoinPanel);
    hide($("admin-editor"));

    if (memberGroupsContent) {
      memberGroupsContent.hidden = true;
    }

    markAuthReady(false);
    if (isProtected) {
      goToSignIn();
      return;
    }
    document.body.classList.add("auth-locked");
    showMembershipChoice();
    hide($("member-dashboard"));
    return;
  }

  if (registrationInProgress) return;

  // Show what we already know at once; the fresh profile follows.
  const remembered = savedMember();
  if (remembered?.uid === user.uid) {
    currentMember = remembered;
    document.documentElement.classList.remove("auth-pending");
  }

  try {
    const profile = await getDoc(doc(db, "members", user.uid));

    if (thisCheck !== profileLoadVersion) return;

    if (!profile.exists() && user.uid !== ADMIN_UID) {
      currentMember = null;
      await signOut(auth);
      return;
    }

    currentMember = profile.exists()
      ? profile.data()
      : { fullName: "Administrator", groupId: "" };

    await displayMemberScreen(user, currentMember);
  } catch (error) {
    console.error("Profile verification error:", error);
    document.documentElement.classList.remove("auth-pending");

    // Offline: carry on with the remembered profile.
    if (currentMember) {
      if (page === "chat") prepareChat();
      return;
    }

    currentMember = null;
    hide($("admin-editor"));
    showMembershipChoice();

    showMessage(
      loginMessage,
      "We could not verify your membership. Check your connection and try again.",
      "error"
    );
  }
});

// ======================================================
// 10. GROUP MEMBER COUNTS
// ======================================================

function startGroupCountListener() {
  if (!currentUser) return;

  if (unsubscribeGroupCounts) {
    unsubscribeGroupCounts();
    unsubscribeGroupCounts = null;
  }

  unsubscribeGroupCounts = onSnapshot(
    collection(db, "groupMemberships"),
    snapshot => {
      const counts = {};

      Object.keys(GROUPS).forEach(groupId => {
        counts[groupId] = 0;
      });

      snapshot.forEach(memberDocument => {
        const groupId = memberDocument.data().groupId;

        if (Object.hasOwn(counts, groupId)) {
          counts[groupId]++;
        }
      });

      Object.entries(GROUPS).forEach(([groupId, group]) => {
        const countElement = $(group.countId);

        if (countElement) {
          countElement.textContent = `Members: ${counts[groupId]}`;
        }
      });
    },
    error => console.error("Group count listener error:", error)
  );
}

function addGroupIcons() {
  Object.entries(GROUPS).forEach(([groupId, group]) => {
    const card =
      document.querySelector(`[data-group="${groupId}"]`) ||
      $(`group-${groupId}`);

    if (!card || card.querySelector(".group-icon")) return;

    const icon = document.createElement("span");
    icon.className = "group-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = `<i data-lucide="${group.icon}"></i>`;

    card.prepend(icon);
  });
}

// ======================================================
// 11. DEFAULT STORY AND DISCUSSION QUESTIONS
// ======================================================

const defaultContent = {
  title: "LIFE AFTER CAMPUS",
  subtitle: "A story about success, choices, faith and values",

  story: `After graduation, Vincent and Annastacia entered the job market with the same dream: to build successful lives. Months passed, but neither could find a stable job. Vincent survived through small jobs while Annastacia struggled with rent, family pressure, and constant rejection.

Every morning, Vincent would wake up early, dress for interviews, and send applications. Most days ended with no response. He started taking temporary jobs just to put food on the table. His friends seemed to be moving ahead, and every graduation photo or new-job announcement on social media made him question whether he was falling behind.

Annastacia's situation became even more difficult. Her rent was overdue, her family needed her support, and she was constantly being asked when she would finally get a “real job.” Eventually, she got an opportunity at a big company. For the first time in months, she felt that her life was finally changing.

However, her boss soon made it clear that her career would move faster if she was willing to give him more than her work. At first, Annastacia refused and tried to prove herself through hard work. But as the pressure increased, she began wondering whether her principles could survive in a world where people seemed willing to do anything to get ahead.

Eventually, Annastacia made choices that helped her climb the corporate ladder, even though they conflicted with her values. Her salary increased, her lifestyle changed, and people began admiring her success. From the outside, she appeared to have everything. But privately, she struggled with the weight of the decisions she had made to get there.

Vincent, meanwhile, remained at the bottom. He watched former classmates get better jobs while he continued taking small opportunities. There were moments when he wanted to give up and wondered whether honesty, patience, and prayer were actually enough. Yet he continued learning new skills, taking whatever honest opportunities came his way, and trusting that his journey did not have to look like everyone else's.

Years later, Vincent and Annastacia met again. They talked about their lives and realized that neither had experienced the future they had imagined on graduation day. Annastacia had money and a powerful position, but carried regrets she rarely spoke about. Vincent had taken longer to build his career, but he was proud that he had not completely lost himself along the way.

They both learned that life after campus is not simply about finding a job or becoming successful. It is about facing pressure, making difficult choices, dealing with failure, and deciding what you are willing to sacrifice to become the person you want to be.`,

  questions: [
    {
      title: "Understanding Annastacia's Choices",
      text: "Was Annastacia completely wrong for the choices she made considering the financial and social pressure she was under? Where is the line between understanding someone's circumstances and excusing their actions?"
    },
    {
      title: "When Doing Right Feels Like Losing",
      text: "Vincent questioned whether honesty and patience were actually enough. Have you ever felt that doing the right thing puts you at a disadvantage while others seem to succeed through shortcuts?"
    },
    {
      title: "What Does Success Really Mean?",
      text: "What should success mean to a Christian after campus? Is it wealth, career, status, helping family, happiness, faith, or a combination of these?"
    },
    {
      title: "How Much Should We Compromise?",
      text: "If you were in Vincent's position and an opportunity required you to compromise your values, what factors would influence your decision? Is compromise ever justified?"
    },
    {
      title: "Protecting Your Identity",
      text: "Matthew 16:26 asks what it profits someone to gain the whole world but lose their soul. In today's competitive job market, what are young graduates most likely to sacrifice, and how can they protect their faith, values and identity?"
    }
  
  ],

  verses: [
    {
      reference: "Proverbs 16:8",
      text: "Better is a little with righteousness than great revenues with injustice."
    },
    {
      reference: "Matthew 16:26",
      text: "For what will it profit a man if he gains the whole world and forfeits his soul?"
    },
    {
      reference: "Psalm 37:7",
      text: "Be still before the Lord and wait patiently for him."
    },
    {
      reference: "Proverbs 3:5–6",
      text: "Trust in the Lord with all your heart and lean not on your own understanding."
    }
  ]
};


// ======================================================
// 12. RENDER STORY AND QUESTIONS
// ======================================================

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
// blank lines separate paragraphs and verses; everything else is kept as typed
const blocksOf = value => String(value ?? "").split(/\n[ \t]*\n/).filter(block => block.trim());

// A first line like "John 3:16" is shown as the verse's heading. Nothing is removed.
function toVerse(block) {
  const lines = block.replace(/^\n+|\s+$/g, "").split("\n");
  const heading = lines.length > 1 && lines[0].length <= 40 && /\d+\s*:\s*\d+/.test(lines[0]);
  return heading
    ? { reference: lines[0].trim(), text: lines.slice(1).join("\n") }
    : { reference: "", text: lines.join("\n") };
}

// saved content may leave a part empty on purpose; only a missing part uses the default
const part = (content, key) => content[key] ?? defaultContent[key];

function renderStoryAndQuestions(content) {
  const title = part(content, "title");
  const subtitle = part(content, "subtitle");
  const storySection = $("story");
  const storyHeading = storySection?.querySelector(".section-heading h2");
  const storySubtitle = storySection?.querySelector(".section-heading p");
  const storyCard = storySection?.querySelector(".story-card");

  if (storyHeading) storyHeading.textContent = title;
  if (storySubtitle) storySubtitle.textContent = subtitle;
  storyCard?.replaceChildren(...blocksOf(part(content, "story")).map(text => el("p", "", text)));

  document.querySelectorAll("[data-weekly-title]").forEach(node => { node.textContent = title; });
  document.querySelectorAll("[data-weekly-subtitle]").forEach(node => { node.textContent = subtitle; });

  const versesDisplay = $("bible-verses-display");
  if (versesDisplay) {
    const verses = part(content, "verses");
    versesDisplay.replaceChildren(...verses.map(verse => {
      const card = el("div", "verse-card");
      if (verse.reference) card.append(el("span", "verse-reference", verse.reference));
      card.append(el("p", "", verse.text || ""));
      return card;
    }));
    const wrapper = versesDisplay.closest(".verses-section");
    if (wrapper) wrapper.hidden = !verses.length;
  }

  const list = document.querySelector("#questions .questions-list");
  if (list) {
    const questions = part(content, "questions");
    list.replaceChildren(...questions.map((question, index) => {
      const card = el("div", "question-card");
      const body = el("div");
      if (question.title) body.append(el("h3", "", question.title));
      body.append(el("p", "", question.text || ""));
      card.append(el("span", "question-number", String(index + 1).padStart(2, "0")), body);
      return card;
    }));
    list.parentElement.querySelector(".section-heading").hidden = !questions.length;
  }
}

// ======================================================
// 13. ADMIN EDITOR: READ AND FILL FIELDS
// ======================================================

// true from the first keystroke until saved or reset, so typing is never overwritten
let adminDirty = false;
const questionList = () => $("admin-question-list");
const joined = (heading, text) => [heading, text].filter(Boolean).join("\n");

function addQuestionField(value = "") {
  const row = el("div", "admin-question");
  const box = el("textarea");
  box.rows = 3;
  box.value = value;
  box.placeholder = "Type the question any way you like";
  box.setAttribute("aria-label", "Question");
  const remove = el("button", "admin-remove", "Remove");
  remove.type = "button";
  remove.addEventListener("click", () => { row.remove(); adminDirty = true; });
  row.append(box, remove);
  questionList()?.append(row);
  return box;
}

function fillAdminForm(content) {
  if (adminDirty || !questionList()) return;
  setFieldValue(part(content, "title"), "admin-story-title");
  setFieldValue(part(content, "subtitle"), "admin-story-subtitle");
  setFieldValue(part(content, "story"), "admin-story-content");
  setFieldValue(
    part(content, "verses").map(verse => joined(verse.reference, verse.text)).join("\n\n"),
    "admin-bible-verses"
  );
  questionList().replaceChildren();
  part(content, "questions").forEach(question => addQuestionField(joined(question.title, question.text)));
}

function readAdminForm() {
  return {
    title: getFieldValue("admin-story-title"),
    subtitle: getFieldValue("admin-story-subtitle"),
    story: getFieldValue("admin-story-content"),
    questions: [...questionList().querySelectorAll("textarea")]
      .map(box => box.value.trim())
      .filter(Boolean)
      .map(text => ({ title: "", text })),
    verses: blocksOf(getFieldValue("admin-bible-verses")).map(toVerse)
  };
}

// ======================================================
// 14. LOAD ADMIN CONTENT FROM FIRESTORE
// ======================================================

async function loadAdminContent() {
  if (!isAdmin()) return;

  const messageElement = firstExistingId(
    "admin-editor-message",
    "admin-save-message"
  );

  try {
    const snapshot = await getDoc(
      doc(db, "studyContent", "weeklyStudy")
    );

    const content = snapshot.exists()
      ? { ...defaultContent, ...snapshot.data() }
      : defaultContent;

    renderStoryAndQuestions(content);
    fillAdminForm(content);

    showMessage(
      messageElement,
      snapshot.exists()
        ? "Your saved content is loaded."
        : "Default content loaded. Save changes to store it in Firebase."
    );
  } catch (error) {
    console.error("Could not load study content:", error);

    renderStoryAndQuestions(defaultContent);
    fillAdminForm(defaultContent);

    showMessage(
      messageElement,
      "Could not load saved content. Check your Firestore rules and internet connection.",
      "error"
    );
  }
}

// ======================================================
// 15. SAVE AND RESET ADMIN CONTENT
// ======================================================

async function saveAdminContent(event) {
  if (event) event.preventDefault();

  const messageElement = firstExistingId(
    "admin-editor-message",
    "admin-save-message"
  );

  if (!isAdmin()) {
    showMessage(
      messageElement,
      "Only the authorized administrator can save content.",
      "error"
    );
    return;
  }

  const content = readAdminForm();

  const button = firstExistingId(
    "admin-save-btn",
    "admin-save-content-btn"
  );

  setLoading(button, true, "Saving…");
  showMessage(messageElement, "Saving changes to Firebase…");

  try {
    await setDoc(
      doc(db, "studyContent", "weeklyStudy"),
      {
        ...content,
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid
      }
    );

    adminDirty = false;
    renderStoryAndQuestions(content);
    fillAdminForm(content);

    showMessage(
      messageElement,
      "Saved successfully. The updated story and questions are now live."
    );
  } catch (error) {
    console.error("Content save failed:", error);

    showMessage(
      messageElement,
      "Save failed. Check the Firestore rules for studyContent and confirm your admin account.",
      "error"
    );
  } finally {
    setLoading(button, false);
  }
}

const adminForm = $("admin-content-form");
adminForm?.addEventListener("input", () => { adminDirty = true; });
$("admin-add-question")?.addEventListener("click", () => { addQuestionField().focus(); adminDirty = true; });

adminForm?.addEventListener("submit", saveAdminContent);

const adminSaveButton = firstExistingId(
  "admin-save-btn",
  "admin-save-content-btn"
);

adminSaveButton?.addEventListener("click", event => {
  // A submit button is handled by the form's submit listener.
  if (event.currentTarget.type === "submit" && adminForm) return;
  saveAdminContent(event);
});

$("admin-reset-btn")?.addEventListener("click", async () => {
  if (!isAdmin()) return;
  adminDirty = false;
  await loadAdminContent();
});

// ======================================================
// 16. LIVE CONTENT UPDATES
// ======================================================

function startStudyContentListener() {
  if (!currentUser) return;

  if (unsubscribeStudyContent) {
    unsubscribeStudyContent();
    unsubscribeStudyContent = null;
  }

  unsubscribeStudyContent = onSnapshot(
    doc(db, "studyContent", "weeklyStudy"),
    snapshot => {
      const content = snapshot.exists()
        ? { ...defaultContent, ...snapshot.data() }
        : defaultContent;

      renderStoryAndQuestions(content);

      // fillAdminForm leaves unsaved typing alone
      if (isAdmin()) {
        fillAdminForm(content);
      }
    },
    error => {
      console.error("Study content listener error:", error);
      renderStoryAndQuestions(defaultContent);
    }
  );
}

// ======================================================
// 17. CHAT DISPLAY NAME
// ======================================================

function getChatName() {
  try {
    return localStorage.getItem("stMonicaChatName") || "";
  } catch (error) {
    console.warn("Could not read chat name:", error);
    return "";
  }
}

function saveChatName(name) {
  try {
    localStorage.setItem("stMonicaChatName", name);
  } catch (error) {
    console.warn("Could not save chat name:", error);
  }
}

function updateChatNameDisplays(name) {
  const currentName = chatField(
    "chat-current-user",
    "current-user-name"
  );

  if (currentName) currentName.textContent = name;

  const nameInput = chatField(
    "chat-display-name",
    "anonymous-name"
  );

  if (nameInput) nameInput.value = name;
}

// ======================================================
// 18. PREPARE CHAT SCREEN
// ======================================================

function prepareChat() {
  if (!isMember()) {
    show(chatJoinPanel);
    hide(chatRoom);

    showMessage(
      chatField("chat-join-message", "chat-login-message"),
      "Please sign in to your St. Monica account first.",
      "error"
    );

    return;
  }

  const savedName = getChatName();

  if (!savedName) {
    show(chatJoinPanel);
    hide(chatRoom);

    const nameInput = chatField(
      "chat-display-name",
      "anonymous-name"
    );

    if (nameInput && currentMember?.fullName) {
      nameInput.value = currentMember.fullName;
    }

    return;
  }

  hide(chatJoinPanel);
  show(chatRoom);
  updateChatNameDisplays(savedName);
  listenForChatMessages();
}

// ======================================================
// 19. JOIN CHAT
// ======================================================

async function joinChat(event) {
  event?.preventDefault();

  if (!isMember()) {
    showMessage(
      chatField("chat-join-message", "chat-login-message"),
      "Please sign in to your St. Monica account first.",
      "error"
    );

    showSection("membership");
    return;
  }

  const nameInput = chatField(
    "chat-display-name",
    "anonymous-name"
  );

  const name = nameInput?.value.trim() || "";

  if (name.length < 2 || name.length > 25) {
    showMessage(
      chatField("chat-join-message", "chat-login-message"),
      "Choose a chat name between 2 and 25 characters.",
      "error"
    );
    return;
  }

  saveChatName(name);
  updateChatNameDisplays(name);

  showMessage(
    chatField("chat-join-message", "chat-login-message"),
    ""
  );

  prepareChat();
}

chatField("chat-join-form")?.addEventListener("submit", joinChat);

chatField("chat-join-btn", "enter-chat-btn")?.addEventListener(
  "click",
  event => {
    if (event.currentTarget.form) return;
    joinChat(event);
  }
);

// ======================================================
// 20. LOAD CHAT MESSAGES IN REAL TIME
// ======================================================

function listenForChatMessages() {
  if (!chatMessages || !isMember()) return;

  if (unsubscribeChat) {
    unsubscribeChat();
    unsubscribeChat = null;
  }

  const messagesQuery = query(
    collection(db, "publicChatMessages"),
    orderBy("timestamp", "asc"),
    limit(100)
  );

  unsubscribeChat = onSnapshot(
    messagesQuery,
    snapshot => {
      chatMessages.replaceChildren();

      if (snapshot.empty) {
        const empty = document.createElement("p");
        empty.className = "chat-empty-state";
        empty.textContent = "Be the first to start the conversation.";
        chatMessages.appendChild(empty);
        return;
      }

      snapshot.forEach(messageDocument => {
        renderChatMessage(
          messageDocument.id,
          messageDocument.data()
        );
      });

      chatMessages.scrollTop = chatMessages.scrollHeight;
    },
    error => {
      console.error("Chat listener error:", error);

      showMessage(
        chatField("chat-message-status", "chat-login-message"),
        "Unable to load chat. Check your internet connection and Firestore rules.",
        "error"
      );
    }
  );
}

// ======================================================
// 21. DISPLAY A CHAT MESSAGE
// ======================================================

function renderChatMessage(id, message) {
  const ownMessage =
    currentUser?.uid && message.uid === currentUser.uid;

  const wrapper = document.createElement("div");

  wrapper.className = ownMessage
    ? "message-wrapper own-message"
    : "message-wrapper other-message";

  wrapper.dataset.messageId = id;

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";

  if (message.replyText) {
    const quote = document.createElement("div");
    quote.className = "reply-preview";

    const quotedName = document.createElement("strong");
    quotedName.textContent = message.replyUser || "Member";

    const quotedText = document.createElement("p");
    quotedText.textContent = message.replyText;

    quote.append(quotedName, quotedText);
    bubble.appendChild(quote);
  }

  const name = document.createElement("strong");
  name.className = "message-user";
  name.textContent = ownMessage ? "You" : (message.user || "Member");

  const text = document.createElement("p");
  text.className = "message-text";
  text.textContent = message.text || "";

  const time = document.createElement("span");
  time.className = "message-time";

  if (typeof message.timestamp === "number") {
    time.textContent = new Date(message.timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  } else if (message.timestamp?.toDate) {
    time.textContent = message.timestamp.toDate().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  bubble.append(name, text, time);
  wrapper.appendChild(bubble);

  const replyButton = document.createElement("button");
  replyButton.type = "button";
  replyButton.className = "reply-message-button";
  replyButton.textContent = "Reply";

  replyButton.addEventListener("click", () => {
    setReply({ ...message, id });
  });

  wrapper.appendChild(replyButton);

  wrapper.addEventListener("touchstart", event => {
    chatTouchStartX = event.changedTouches[0].screenX;
  }, { passive: true });

  wrapper.addEventListener("touchend", event => {
    const endX = event.changedTouches[0].screenX;

    if (
      chatTouchStartX !== null &&
      chatTouchStartX - endX > 65
    ) {
      setReply({ ...message, id });
    }

    chatTouchStartX = null;
  }, { passive: true });

  chatMessages.appendChild(wrapper);
}

// ======================================================
// 22. REPLY TO A MESSAGE
// ======================================================

function setReply(message) {
  replyToMessage = {
    id: message.id || "",
    user: message.user || "Member",
    text: message.text || ""
  };

  const preview = chatField(
    "chat-reply-preview",
    "reply-preview"
  );

  const replyName = chatField(
    "chat-reply-name",
    "reply-preview-user"
  );

  const replyText = chatField(
    "chat-reply-text",
    "reply-preview-text"
  );

  if (preview) {
    preview.hidden = false;
    preview.style.display = "flex";
  }

  if (replyName) replyName.textContent = replyToMessage.user;
  if (replyText) replyText.textContent = replyToMessage.text;

  chatField("chat-message-input", "message-input")?.focus();
}

function cancelReply() {
  replyToMessage = null;

  const preview = chatField(
    "chat-reply-preview",
    "reply-preview"
  );

  if (preview) {
    preview.hidden = true;
    preview.style.display = "none";
  }

  const replyName = chatField(
    "chat-reply-name",
    "reply-preview-user"
  );

  const replyText = chatField(
    "chat-reply-text",
    "reply-preview-text"
  );

  if (replyName) replyName.textContent = "";
  if (replyText) replyText.textContent = "";
}

chatField(
  "chat-cancel-reply-btn",
  "cancel-reply-btn"
)?.addEventListener("click", cancelReply);

// ======================================================
// 23. CHANGE CHAT NAME
// ======================================================

function changeChatName() {
  if (!isMember()) {
    showSection("membership");
    return;
  }

  const proposed = prompt(
    "Choose your chat display name:",
    getChatName() || currentMember?.fullName || ""
  );

  if (proposed === null) return;

  const name = proposed.trim();

  if (name.length < 2 || name.length > 25) {
    alert("Your name must contain between 2 and 25 characters.");
    return;
  }

  saveChatName(name);
  updateChatNameDisplays(name);
}

chatField(
  "chat-change-name-btn",
  "change-name-btn"
)?.addEventListener("click", changeChatName);

$("change-name-bottom-btn")?.addEventListener(
  "click",
  changeChatName
);

// ======================================================
// 24. EMOJI PICKER
// ======================================================

$("emoji-btn")?.addEventListener("click", () => {
  const emojis = [
    "🙏", "❤️", "😊", "😂", "👍",
    "🕊️", "✝️", "🙌", "✨", "💯"
  ];

  const choice = prompt(
    "Choose an emoji by entering its number:\n\n" +
    emojis.map((emoji, index) => `${index + 1}. ${emoji}`).join("\n")
  );

  if (choice === null) return;

  const index = Number.parseInt(choice, 10) - 1;

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= emojis.length
  ) {
    alert("Choose a number from 1 to 10.");
    return;
  }

  const input = chatField("chat-message-input", "message-input");

  if (input) {
    input.value += emojis[index];
    input.focus();
  }
});

// ======================================================
// 25. SEND A CHAT MESSAGE
// ======================================================

async function sendChatMessage(event) {
  event.preventDefault();

  if (!isMember()) {
    showMessage(
      chatField("chat-message-status", "chat-login-message"),
      "Please sign in before sending a message.",
      "error"
    );

    showSection("membership");
    return;
  }

  const input = chatField("chat-message-input", "message-input");
  const text = input?.value.trim() || "";

  if (!text) return;

  if (text.length > 500) {
    showMessage(
      chatField("chat-message-status"),
      "Messages cannot exceed 500 characters.",
      "error"
    );
    return;
  }

  const sendButton = chatField("chat-send-btn", "send-message-btn");

  setLoading(sendButton, true, "Sending…");
  showMessage(chatField("chat-message-status"), "");

  try {
    const data = {
      user: getChatName() ||
        currentMember.fullName ||
        "St. Monica Member",
      text,
      uid: currentUser.uid,
      timestamp: Date.now()
    };

    if (replyToMessage) {
      data.replyTo = replyToMessage.id;
      data.replyUser = replyToMessage.user;
      data.replyText = replyToMessage.text;
    }

    await addDoc(
      collection(db, "publicChatMessages"),
      data
    );

    if (input) input.value = "";
    cancelReply();
  } catch (error) {
    console.error("Could not send chat message:", error);

    showMessage(
      chatField("chat-message-status"),
      "Your message could not be sent. Check your connection and Firestore rules.",
      "error"
    );
  } finally {
    setLoading(sendButton, false);
  }
}

chatField(
  "chat-message-form",
  "chat-form"
)?.addEventListener("submit", sendChatMessage);

// ======================================================
// 26. INITIALIZE THE WEBSITE
// ======================================================

renderStoryAndQuestions(defaultContent);
addGroupIcons();
