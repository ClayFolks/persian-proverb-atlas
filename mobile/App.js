// Made by Farbod Yekta.
/**
 * Persian Proverb Atlas: React Native (Expo) companion app.
 * Tabs: Today (proverb of the day), Explore (search + themes), Quiz, Saved.
 * Uses the bundled JSON dataset and the shared core logic in src/core.js.
 */
import React, { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Share,
  useColorScheme,
} from "react-native";
import dataset from "./data/proverbs.json";
import themesData from "./data/themes.json";
import * as core from "./src/core.js";

const PROVERBS = dataset.proverbs;
const THEMES = core.themeCounts(PROVERBS, themesData.themes);

const LIGHT = {
  bg: "#f6efe1", card: "#fffaf0", card2: "#f8f0df", ink: "#1f1b2e", muted: "#6b6278",
  line: "#e2d3b6", lapis: "#1b2a6b", saffron: "#d99a2b", saffronLight: "#f2c766", cream: "#f8f1e2",
};
const DARK = {
  bg: "#0c1024", card: "#151b3b", card2: "#1a2147", ink: "#f3ecdc", muted: "#a9a3bd",
  line: "#2a3260", lapis: "#2a3f9d", saffron: "#e0a83a", saffronLight: "#f2c766", cream: "#f8f1e2",
};

function themeName(id) {
  const t = THEMES.find((x) => x.id === id);
  return t ? t.name : id;
}

function proverbText(p) {
  return p.fa + "\n" + p.transliteration + "\nLiteral: " + p.literal + "\nMeaning: " + p.meaning + "\nEnglish equivalent: " + p.englishEquivalent;
}

function Chip({ label, active, onPress, C }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, { borderColor: active ? C.lapis : C.line, backgroundColor: active ? C.lapis : C.card }]}
    >
      <Text style={{ color: active ? "#fff" : C.ink, fontWeight: "600", fontSize: 13 }}>{label}</Text>
    </TouchableOpacity>
  );
}

function ProverbCard({ p, C, favs, toggleFav }) {
  const [open, setOpen] = useState(false);
  const [showLiteral, setShowLiteral] = useState(false);
  const fav = favs.indexOf(p.id) !== -1;
  return (
    <View style={[styles.card, { backgroundColor: C.card, borderColor: C.line }]}>
      <View style={styles.rowBetween}>
        <Text style={[styles.cardFa, { color: C.ink }]}>{p.fa}</Text>
        <TouchableOpacity onPress={() => toggleFav(p.id)} accessibilityLabel="Toggle favorite">
          <Text style={{ fontSize: 22, color: fav ? "#a8324a" : C.muted }}>{fav ? "♥" : "♡"}</Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.translit, { color: C.muted }]}>{p.transliteration}</Text>
      <View style={styles.segment}>
        <TouchableOpacity onPress={() => setShowLiteral(true)} style={[styles.segBtn, showLiteral && { backgroundColor: C.saffron }]}>
          <Text style={{ color: showLiteral ? "#1b1406" : C.muted, fontWeight: "600", fontSize: 12 }}>Literal</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setShowLiteral(false)} style={[styles.segBtn, !showLiteral && { backgroundColor: C.saffron }]}>
          <Text style={{ color: !showLiteral ? "#1b1406" : C.muted, fontWeight: "600", fontSize: 12 }}>Real meaning</Text>
        </TouchableOpacity>
      </View>
      <Text style={{ color: C.ink, fontSize: 15, marginTop: 6 }}>{showLiteral ? p.literal : p.meaning}</Text>
      <Text style={{ color: C.muted, marginTop: 6 }}>
        ≈ English: <Text style={{ color: C.ink, fontWeight: "600" }}>{p.englishEquivalent}</Text>
      </Text>
      {open && (
        <View style={[styles.details, { borderColor: C.line }]}>
          {p.example ? (
            <>
              <Text style={[styles.exampleFa, { color: C.ink }]}>{p.example.fa}</Text>
              <Text style={{ color: C.muted }}>{p.example.en}</Text>
            </>
          ) : null}
          {p.note ? <Text style={{ color: C.muted, marginTop: 6 }}>{p.note}</Text> : null}
          <Text style={{ color: C.muted, fontSize: 12, marginTop: 6 }}>Source: {p.source}</Text>
        </View>
      )}
      <View style={[styles.row, { marginTop: 10 }]}>
        <TouchableOpacity onPress={() => setOpen(!open)} style={[styles.smallBtn, { borderColor: C.line }]}>
          <Text style={{ color: C.ink, fontWeight: "600", fontSize: 13 }}>{open ? "Hide details" : "Example & notes"}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => Share.share({ message: proverbText(p) }).catch(() => {})} style={[styles.smallBtn, { borderColor: C.line }]}>
          <Text style={{ color: C.ink, fontWeight: "600", fontSize: 13 }}>Share</Text>
        </TouchableOpacity>
      </View>
      <View style={[styles.wrap, { marginTop: 10 }]}>
        {p.themes.map((t) => (
          <View key={t} style={[styles.tag, { backgroundColor: C.card2 }]}>
            <Text style={{ color: C.muted, fontSize: 12, fontWeight: "600" }}>{themeName(t)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function TodayScreen({ C, favs, toggleFav }) {
  const day = core.isoDay(new Date());
  const today = core.proverbOfTheDay(PROVERBS, day);
  const [current, setCurrent] = useState(today);
  const [mode, setMode] = useState("meaning");
  const fav = favs.indexOf(current.id) !== -1;
  const text = mode === "literal" ? current.literal : mode === "english" ? current.englishEquivalent : current.meaning;
  const related = core.relatedProverbs(PROVERBS, current, 3);
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <View style={[styles.hero, { backgroundColor: C.lapis }]}>
        <Text style={[styles.eyebrow, { color: C.saffronLight }]}>{current.id === today.id ? "PROVERB OF THE DAY" : "RANDOM PROVERB"}</Text>
        <Text style={styles.heroDate}>{day}</Text>
        <Text style={styles.heroFa}>{current.fa}</Text>
        <Text style={styles.heroTranslit}>{current.transliteration}</Text>
        <View style={styles.heroSwitch}>
          {[["literal", "Literal"], ["meaning", "Real meaning"], ["english", "English"]].map(([m, label]) => (
            <TouchableOpacity key={m} onPress={() => setMode(m)} style={[styles.segBtn, mode === m && { backgroundColor: C.saffronLight }]}>
              <Text style={{ color: mode === m ? "#1b1406" : C.cream, fontWeight: "600", fontSize: 12 }}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.heroMeaning}>{text}</Text>
        <View style={[styles.wrap, { marginTop: 14 }]}>
          <TouchableOpacity onPress={() => toggleFav(current.id)} style={styles.heroBtn}>
            <Text style={styles.heroBtnText}>{fav ? "♥ Saved" : "♡ Save"}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => Share.share({ message: proverbText(current) }).catch(() => {})} style={styles.heroBtn}>
            <Text style={styles.heroBtnText}>Share</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              let pick = core.randomProverb(PROVERBS);
              while (PROVERBS.length > 1 && pick.id === current.id) pick = core.randomProverb(PROVERBS);
              setCurrent(pick);
            }}
            style={styles.heroBtn}
          >
            <Text style={styles.heroBtnText}>Surprise me</Text>
          </TouchableOpacity>
          {current.id !== today.id && (
            <TouchableOpacity onPress={() => setCurrent(today)} style={styles.heroBtn}>
              <Text style={styles.heroBtnText}>Today</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      <Text style={[styles.h2, { color: C.ink }]}>Related proverbs</Text>
      {related.map((p) => <ProverbCard key={p.id} p={p} C={C} favs={favs} toggleFav={toggleFav} />)}
    </ScrollView>
  );
}

function ExploreScreen({ C, favs, toggleFav }) {
  const [q, setQ] = useState("");
  const [theme, setTheme] = useState("all");
  const list = useMemo(() => core.filterProverbs(PROVERBS, { q, theme }), [q, theme]);
  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={[styles.h1, { color: C.ink }]}>Explore</Text>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search Persian, transliteration, meaning…"
        placeholderTextColor={C.muted}
        style={[styles.input, { backgroundColor: C.card, borderColor: C.line, color: C.ink }]}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 10 }}>
        <View style={styles.row}>
          <Chip label={"All (" + PROVERBS.length + ")"} active={theme === "all"} onPress={() => setTheme("all")} C={C} />
          {THEMES.map((t) => (
            <Chip key={t.id} label={t.name + " (" + t.count + ")"} active={theme === t.id} onPress={() => setTheme(t.id)} C={C} />
          ))}
        </View>
      </ScrollView>
      <Text style={{ color: C.muted, marginBottom: 8 }}>{list.length} proverbs</Text>
      {list.map((p) => <ProverbCard key={p.id} p={p} C={C} favs={favs} toggleFav={toggleFav} />)}
      {!list.length && <Text style={{ color: C.muted, textAlign: "center", marginTop: 30 }}>No proverbs match.</Text>}
    </ScrollView>
  );
}

const QUIZ_LENGTH = 10;

function QuizScreen({ C }) {
  const [mode, setMode] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answered, setAnswered] = useState(null);

  const start = (m) => {
    setMode(m);
    setQuestions(core.buildQuiz(PROVERBS, { count: QUIZ_LENGTH, mode: m, seed: String(Date.now()) }));
    setIndex(0); setScore(0); setStreak(0); setAnswered(null);
  };

  if (!mode) {
    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Text style={[styles.h1, { color: C.ink }]}>Quiz</Text>
        <Text style={{ color: C.muted, marginBottom: 14 }}>Read the literal Persian proverb, then choose the answer.</Text>
        {[["meaning", "Guess the meaning"], ["english", "Match the English proverb"]].map(([m, label]) => (
          <TouchableOpacity key={m} onPress={() => start(m)} style={[styles.card, { backgroundColor: C.card, borderColor: C.line }]}>
            <Text style={[styles.h2, { color: C.ink, marginTop: 0 }]}>{label}</Text>
            <Text style={{ color: C.saffron, fontWeight: "700" }}>Start 10 questions →</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }

  if (index >= questions.length) {
    return (
      <ScrollView contentContainerStyle={[styles.screen, { alignItems: "center" }]}>
        <Text style={[styles.h1, { color: C.ink }]}>Round complete</Text>
        <Text style={{ fontSize: 52, fontWeight: "700", color: C.saffron }}>{score} / {questions.length}</Text>
        <TouchableOpacity onPress={() => start(mode)} style={[styles.primaryBtn, { backgroundColor: C.saffron }]}>
          <Text style={{ fontWeight: "700", color: "#1b1406" }}>Play again</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setMode(null)} style={[styles.smallBtn, { borderColor: C.line, marginTop: 10 }]}>
          <Text style={{ color: C.ink, fontWeight: "600" }}>Change mode</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  const item = questions[index];
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <View style={styles.rowBetween}>
        <Text style={{ color: C.muted, fontWeight: "600" }}>Question {index + 1} of {questions.length}</Text>
        <Text style={{ color: C.ink, fontWeight: "600" }}>Score {score} · Streak {streak} 🔥</Text>
      </View>
      <View style={[styles.card, { backgroundColor: C.card, borderColor: C.line, marginTop: 10 }]}>
        <Text style={[styles.quizFa, { color: C.ink }]}>{item.fa}</Text>
        <Text style={[styles.translit, { color: C.muted, textAlign: "center" }]}>{item.transliteration}</Text>
        <Text style={{ color: C.muted, fontStyle: "italic", textAlign: "center", marginBottom: 10 }}>Literal: {item.literal}</Text>
        <Text style={{ color: C.ink, fontWeight: "600", marginBottom: 8 }}>{item.prompt}</Text>
        {item.options.map((opt, i) => {
          let bg = C.card2;
          if (answered != null) {
            if (i === item.answerIndex) bg = "#bfe8cf";
            else if (i === answered) bg = "#f3c2cc";
          }
          return (
            <TouchableOpacity
              key={i}
              disabled={answered != null}
              onPress={() => {
                setAnswered(i);
                if (i === item.answerIndex) { setScore(score + 1); setStreak(streak + 1); } else setStreak(0);
              }}
              style={[styles.option, { backgroundColor: bg, borderColor: C.line }]}
            >
              <Text style={{ color: answered != null && (i === item.answerIndex || i === answered) ? "#1f1b2e" : C.ink }}>{opt}</Text>
            </TouchableOpacity>
          );
        })}
        {answered != null && (
          <View style={{ marginTop: 10 }}>
            <Text style={{ color: C.ink, fontWeight: "700" }}>{answered === item.answerIndex ? "Correct!" : "Not quite."}</Text>
            <Text style={{ color: C.ink, marginTop: 4 }}>{item.explanation}</Text>
            <Text style={{ color: C.muted, marginTop: 4 }}>English equivalent: {item.englishEquivalent}</Text>
            <TouchableOpacity
              onPress={() => { setIndex(index + 1); setAnswered(null); }}
              style={[styles.primaryBtn, { backgroundColor: C.saffron, alignSelf: "flex-end" }]}
            >
              <Text style={{ fontWeight: "700", color: "#1b1406" }}>{index + 1 < questions.length ? "Next →" : "See results"}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function SavedScreen({ C, favs, toggleFav }) {
  const list = favs.map((id) => core.getProverb(PROVERBS, id)).filter(Boolean);
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <View style={styles.rowBetween}>
        <Text style={[styles.h1, { color: C.ink }]}>Saved</Text>
        {list.length > 0 && (
          <TouchableOpacity
            onPress={() => Share.share({ message: JSON.stringify({ count: list.length, favorites: list }, null, 2) }).catch(() => {})}
            style={[styles.smallBtn, { borderColor: C.line }]}
          >
            <Text style={{ color: C.ink, fontWeight: "600", fontSize: 13 }}>Export JSON</Text>
          </TouchableOpacity>
        )}
      </View>
      {!list.length && <Text style={{ color: C.muted, marginTop: 20 }}>Nothing saved yet. Tap ♡ on a proverb to keep it here.</Text>}
      {list.map((p) => <ProverbCard key={p.id} p={p} C={C} favs={favs} toggleFav={toggleFav} />)}
    </ScrollView>
  );
}

export default function App() {
  const scheme = useColorScheme();
  const [dark, setDark] = useState(scheme === "dark");
  const C = dark ? DARK : LIGHT;
  const [tab, setTab] = useState("today");
  const [favs, setFavs] = useState([]);

  useEffect(() => { setDark(scheme === "dark"); }, [scheme]);

  const toggleFav = (id) => setFavs((f) => (f.indexOf(id) !== -1 ? f.filter((x) => x !== id) : f.concat([id])));

  const tabs = [["today", "Today"], ["explore", "Explore"], ["quiz", "Quiz"], ["saved", "Saved" + (favs.length ? " (" + favs.length + ")" : "")]];

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: C.bg }]}>
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      <View style={[styles.header, { borderColor: C.line }]}>
        <View>
          <Text style={[styles.brand, { color: C.ink }]}>Persian Proverb <Text style={{ color: C.saffron, fontStyle: "italic" }}>Atlas</Text></Text>
          <Text style={{ color: C.muted, textAlign: "right", fontSize: 12 }}>اطلس ضرب‌المثل‌های فارسی</Text>
        </View>
        <TouchableOpacity onPress={() => setDark(!dark)} style={[styles.smallBtn, { borderColor: C.line }]}>
          <Text style={{ color: C.ink }}>{dark ? "☀" : "☾"}</Text>
        </TouchableOpacity>
      </View>
      <View style={{ flex: 1 }}>
        {tab === "today" && <TodayScreen C={C} favs={favs} toggleFav={toggleFav} />}
        {tab === "explore" && <ExploreScreen C={C} favs={favs} toggleFav={toggleFav} />}
        {tab === "quiz" && <QuizScreen C={C} />}
        {tab === "saved" && <SavedScreen C={C} favs={favs} toggleFav={toggleFav} />}
      </View>
      <View style={[styles.tabbar, { borderColor: C.line, backgroundColor: C.card }]}>
        {tabs.map(([id, label]) => (
          <TouchableOpacity key={id} onPress={() => setTab(id)} style={styles.tab}>
            <Text style={{ color: tab === id ? C.saffron : C.muted, fontWeight: "700" }}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={[styles.footer, { color: C.muted, backgroundColor: C.card }]}>Copyright (c) 2026 ClayFolks</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  brand: { fontSize: 20, fontWeight: "700" },
  screen: { padding: 16, paddingBottom: 32 },
  hero: { borderRadius: 22, padding: 20 },
  eyebrow: { fontSize: 12, fontWeight: "700", letterSpacing: 2 },
  heroDate: { color: "rgba(248,241,226,0.75)", fontSize: 12, marginTop: 2 },
  heroFa: { color: "#f8f1e2", fontSize: 30, lineHeight: 50, textAlign: "right", writingDirection: "rtl", fontWeight: "700", marginTop: 10 },
  heroTranslit: { color: "rgba(248,241,226,0.8)", fontStyle: "italic", marginTop: 4 },
  heroSwitch: { flexDirection: "row", alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 999, padding: 3, marginTop: 12 },
  heroMeaning: { color: "#f8f1e2", fontSize: 18, marginTop: 12, lineHeight: 26 },
  heroBtn: { borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  heroBtnText: { color: "#f8f1e2", fontWeight: "600", fontSize: 13 },
  h1: { fontSize: 26, fontWeight: "700", marginBottom: 8 },
  h2: { fontSize: 20, fontWeight: "700", marginTop: 20, marginBottom: 10 },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 14 },
  cardFa: { flex: 1, fontSize: 24, lineHeight: 40, textAlign: "right", writingDirection: "rtl", fontWeight: "700" },
  translit: { fontStyle: "italic", marginTop: 2 },
  exampleFa: { fontSize: 18, lineHeight: 30, textAlign: "right", writingDirection: "rtl" },
  quizFa: { fontSize: 28, lineHeight: 46, textAlign: "center", writingDirection: "rtl", fontWeight: "700" },
  details: { borderTopWidth: 1, marginTop: 10, paddingTop: 8 },
  row: { flexDirection: "row", gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  segment: { flexDirection: "row", alignSelf: "flex-start", borderRadius: 999, padding: 3, marginTop: 8, backgroundColor: "rgba(127,127,127,0.12)" },
  segBtn: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8 },
  tag: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  smallBtn: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  primaryBtn: { borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10, marginTop: 12 },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  option: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8 },
  tabbar: { flexDirection: "row", borderTopWidth: 1 },
  tab: { flex: 1, alignItems: "center", paddingVertical: 12 },
  footer: { textAlign: "center", fontSize: 11, paddingBottom: 6 },
});
