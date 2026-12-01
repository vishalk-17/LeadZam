import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import Editor from "@monaco-editor/react";
import { useParams, useNavigate } from "react-router";
import axiosClient from "../utils/axiosClient";
import SubmissionHistory from "../components/SubmissionHistory";
import ChatAi from "../components/ChatAi";
import Editorial from "../components/Editorial";

const langMap = {
  cpp: "C++",
  java: "Java",
  javascript: "JavaScript",
};

const languageNames = {
  javascript: "JavaScript",
  java: "Java",
  cpp: "C++",
};

const ProblemPage = () => {
  const [problem, setProblem] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState("javascript");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);

  const [activeLeftTab, setActiveLeftTab] = useState("description");
  const [activeRightTab, setActiveRightTab] = useState("code");

  // Default = DARK
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem("codeplacement-theme") !== "light";
  });

  const editorRef = useRef(null);

  const { problemId } = useParams();
  const navigate = useNavigate();

  const { handleSubmit } = useForm();

  // =========================================================
  // THEME
  // =========================================================

  useEffect(() => {
    localStorage.setItem(
      "codeplacement-theme",
      isDark ? "dark" : "light"
    );
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  // =========================================================
  // FETCH PROBLEM
  // =========================================================

  useEffect(() => {
    const fetchProblem = async () => {
      setLoading(true);

      try {
        const response = await axiosClient.get(
          `/problem/problemById/${problemId}`
        );

        const initialCode = response.data.startCode.find(
          (sc) => sc.language === langMap[selectedLanguage]
        )?.initialCode || "";

        setProblem(response.data);
        setCode(initialCode);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching problem:", error);
        setLoading(false);
      }
    };

    fetchProblem();
  }, [problemId]);

  // =========================================================
  // LANGUAGE CHANGE
  // =========================================================

  useEffect(() => {
    if (problem) {
      const selectedStartCode = problem.startCode.find(
        (sc) => sc.language === langMap[selectedLanguage]
      );

      if (selectedStartCode) {
        setCode(selectedStartCode.initialCode);
      }
    }
  }, [selectedLanguage, problem]);

  // =========================================================
  // EDITOR
  // =========================================================

  const handleEditorChange = (value) => {
    setCode(value || "");
  };

  const handleEditorDidMount = (editor) => {
    editorRef.current = editor;
  };

  const handleLanguageChange = (language) => {
    setSelectedLanguage(language);
  };

  // =========================================================
  // RUN CODE
  // =========================================================

  const handleRun = async () => {
    setLoading(true);
    setRunResult(null);

    try {
      const response = await axiosClient.post(
        `/submission/run/${problemId}`,
        {
          code,
          language: selectedLanguage,
        }
      );

      setRunResult(response.data);
      setLoading(false);
      setActiveRightTab("testcase");
    } catch (error) {
      console.error("Error running code:", error);

      setRunResult({
        success: false,
        error: "Internal server error",
      });

      setLoading(false);
      setActiveRightTab("testcase");
    }
  };

  // =========================================================
  // SUBMIT CODE
  // =========================================================

  const handleSubmitCode = async () => {
    setLoading(true);
    setSubmitResult(null);

    try {
      const response = await axiosClient.post(
        `/submission/submit/${problemId}`,
        {
          code: code,
          language: selectedLanguage,
        }
      );

      setSubmitResult(response.data);
      setLoading(false);
      setActiveRightTab("result");
    } catch (error) {
      console.error("Error submitting code:", error);

      setSubmitResult({
        accepted: false,
        error:
          error?.response?.data?.message ||
          "Internal server error",
      });

      setLoading(false);
      setActiveRightTab("result");
    }
  };

  // =========================================================
  // MONACO LANGUAGE
  // =========================================================

  const getLanguageForMonaco = (lang) => {
    switch (lang) {
      case "javascript":
        return "javascript";
      case "java":
        return "java";
      case "cpp":
        return "cpp";
      default:
        return "javascript";
    }
  };

  // =========================================================
  // DIFFICULTY
  // =========================================================

  const getDifficultyClass = (difficulty) => {
    switch (difficulty) {
      case "easy":
        return isDark
          ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
          : "text-emerald-700 bg-emerald-50 border-emerald-200";

      case "medium":
        return isDark
          ? "text-yellow-400 bg-yellow-500/10 border-yellow-500/20"
          : "text-yellow-700 bg-yellow-50 border-yellow-200";

      case "hard":
        return isDark
          ? "text-red-400 bg-red-500/10 border-red-500/20"
          : "text-red-700 bg-red-50 border-red-200";

      default:
        return isDark
          ? "text-slate-400 bg-slate-500/10 border-slate-500/20"
          : "text-slate-600 bg-slate-100 border-slate-200";
    }
  };

  // =========================================================
  // THEME CLASSES
  // =========================================================

  const pageBg = isDark ? "bg-[#020617]" : "bg-slate-100";
  const panelBg = isDark ? "bg-slate-950" : "bg-white";

  const borderColor = isDark
    ? "border-slate-800"
    : "border-slate-200";

  const primaryText = isDark
    ? "text-white"
    : "text-slate-900";

  const secondaryText = isDark
    ? "text-slate-400"
    : "text-slate-600";

  const mutedText = isDark
    ? "text-slate-500"
    : "text-slate-500";

  const cardBg = isDark
    ? "bg-slate-900/60"
    : "bg-slate-50";

  const inputBg = isDark
    ? "bg-slate-950"
    : "bg-white";

  // =========================================================
  // LOADING
  // =========================================================

  if (loading && !problem) {
    return (
      <div
        className={`min-h-screen ${pageBg} flex items-center justify-center`}
      >
        <div className="text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <span className="text-2xl font-black text-white">
              &lt;/&gt;
            </span>
          </div>

          <div className="loading loading-spinner loading-md text-blue-500 mt-6"></div>

          <p className={`${mutedText} text-sm mt-3`}>
            Loading problem...
          </p>
        </div>
      </div>
    );
  }

  if (!problem) {
    return (
      <div
        className={`min-h-screen ${pageBg} flex items-center justify-center ${primaryText}`}
      >
        <div className="text-center">
          <div className="text-5xl mb-4">😕</div>

          <h2 className="text-2xl font-bold">
            Problem not found
          </h2>

          <button
            onClick={() => navigate("/")}
            className="mt-6 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition"
          >
            Back to Problems
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`h-screen ${pageBg} ${primaryText} flex flex-col overflow-hidden transition-colors duration-300`}
    >

      {/* =====================================================
          TOP NAVBAR
      ====================================================== */}

      <header
        className={`h-14 shrink-0 ${panelBg} border-b ${borderColor} flex items-center justify-between px-4 lg:px-6 transition-colors duration-300`}
      >

        {/* LEFT */}

        <div className="flex items-center gap-3">

          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 group"
          >

            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-md shadow-blue-500/20">
              <span className="text-sm font-black text-white">
                &lt;/&gt;
              </span>
            </div>

            <span
              className={`font-bold text-lg hidden sm:block ${primaryText}`}
            >
              Code<span className="text-blue-500">Placement</span>
            </span>

          </button>

          <div
            className={`hidden md:block h-5 w-px ${
              isDark ? "bg-slate-800" : "bg-slate-200"
            }`}
          />

          <span
            className={`hidden md:block text-sm ${mutedText} truncate max-w-[250px]`}
          >
            Problem Solving
          </span>

        </div>

        {/* CENTER */}

        <div className="hidden lg:flex items-center gap-2 text-xs">

          <span
            className={`px-3 py-1 rounded-full ${
              isDark
                ? "bg-slate-900 border-slate-800 text-slate-500"
                : "bg-slate-100 border-slate-200 text-slate-600"
            } border`}
          >
            💻 Practice Mode
          </span>

        </div>

        {/* RIGHT */}

        <div className="flex items-center gap-2">

          <button
            onClick={() => navigate("/")}
            className={`px-3 py-1.5 rounded-lg text-xs transition ${
              isDark
                ? "text-slate-400 hover:text-white hover:bg-slate-900"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            Problems
          </button>

          {/* THEME TOGGLE */}

          <button
            onClick={toggleTheme}
            title={
              isDark
                ? "Switch to Light Mode"
                : "Switch to Dark Mode"
            }
            className={`relative w-14 h-8 rounded-full p-1 transition-all duration-300 border ${
              isDark
                ? "bg-slate-900 border-slate-700"
                : "bg-slate-200 border-slate-300"
            }`}
          >

            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-sm shadow-md transition-all duration-300 ${
                isDark
                  ? "translate-x-6 bg-slate-700"
                  : "translate-x-0 bg-white"
              }`}
            >
              {isDark ? "🌙" : "☀️"}
            </div>

          </button>

          {/* PROFILE */}

          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white">
            CP
          </div>

        </div>

      </header>

      {/* =====================================================
          MAIN WORKSPACE
      ====================================================== */}

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">

        {/* ===================================================
            LEFT PANEL
        ==================================================== */}

        <section
          className={`w-full lg:w-[46%] xl:w-[44%] flex flex-col min-h-0 border-r ${borderColor} ${panelBg} transition-colors duration-300`}
        >

          {/* LEFT TABS */}

          <div
            className={`h-12 shrink-0 border-b ${borderColor} ${panelBg} flex items-center px-2 overflow-x-auto`}
          >

            {[
              ["description", "📄", "Description"],
              ["editorial", "📖", "Editorial"],
              ["solutions", "💡", "Solutions"],
              ["submissions", "📊", "Submissions"],
              ["chatAI", "🤖", "AI"],
            ].map(([key, icon, label]) => (

              <button
                key={key}
                onClick={() => setActiveLeftTab(key)}
                className={`h-10 px-4 text-xs font-medium whitespace-nowrap rounded-lg mx-0.5 transition-all ${
                  activeLeftTab === key
                    ? isDark
                      ? "bg-blue-500/10 text-blue-400"
                      : "bg-blue-50 text-blue-600"
                    : isDark
                    ? "text-slate-500 hover:text-slate-300 hover:bg-slate-900"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >

                <span className="mr-1.5">
                  {icon}
                </span>

                {label}

              </button>

            ))}

          </div>

          {/* LEFT CONTENT */}

          <div className="flex-1 overflow-y-auto">

            {/* DESCRIPTION */}

            {activeLeftTab === "description" && (

              <div className="p-5 lg:p-7">

                <div className="mb-7">

                  <div className="flex flex-wrap items-center gap-2 mb-4">

                    <span
                      className={`px-2.5 py-1 rounded-md border text-xs font-semibold capitalize ${getDifficultyClass(
                        problem.difficulty
                      )}`}
                    >
                      {problem.difficulty}
                    </span>

                    <span
                      className={`px-2.5 py-1 rounded-md ${
                        isDark
                          ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                          : "bg-blue-50 border-blue-200 text-blue-600"
                      } border text-xs font-medium`}
                    >
                      {problem.tags}
                    </span>

                  </div>

                  <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
                    {problem.title}
                  </h1>

                  <p className={`text-xs ${mutedText} mt-2`}>
                    Problem ID: {problemId}
                  </p>

                </div>

                <div className="mb-8">

                  <h2
                    className={`text-sm font-semibold ${
                      isDark ? "text-slate-300" : "text-slate-800"
                    } mb-3`}
                  >
                    Problem Description
                  </h2>

                  <div
                    className={`text-sm ${secondaryText} leading-7 whitespace-pre-wrap`}
                  >
                    {problem.description}
                  </div>

                </div>

                <div>

                  <div className="flex items-center justify-between mb-4">

                    <h2
                      className={`text-sm font-semibold ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}
                    >
                      Examples
                    </h2>

                    <span className={`text-xs ${mutedText}`}>
                      {problem.visibleTestCases?.length || 0} examples
                    </span>

                  </div>

                  <div className="space-y-4">

                    {problem.visibleTestCases?.map(
                      (example, index) => (

                        <div
                          key={index}
                          className={`rounded-xl border ${borderColor} ${cardBg} overflow-hidden`}
                        >

                          <div
                            className={`px-4 py-3 border-b ${borderColor} flex items-center gap-2`}
                          >

                            <span className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-500 flex items-center justify-center text-xs font-bold">
                              {index + 1}
                            </span>

                            <span className="text-sm font-semibold">
                              Example {index + 1}
                            </span>

                          </div>

                          <div className="p-4 space-y-4 text-xs">

                            <div>

                              <p className={`${mutedText} mb-1`}>
                                Input
                              </p>

                              <div
                                className={`${inputBg} border ${borderColor} rounded-lg px-3 py-2 font-mono ${secondaryText} overflow-x-auto`}
                              >
                                {example.input}
                              </div>

                            </div>

                            <div>

                              <p className={`${mutedText} mb-1`}>
                                Output
                              </p>

                              <div
                                className={`${inputBg} border ${borderColor} rounded-lg px-3 py-2 font-mono text-emerald-500 overflow-x-auto`}
                              >
                                {example.output}
                              </div>

                            </div>

                            {example.explanation && (

                              <div>

                                <p className={`${mutedText} mb-1`}>
                                  Explanation
                                </p>

                                <p
                                  className={`${secondaryText} leading-6`}
                                >
                                  {example.explanation}
                                </p>

                              </div>

                            )}

                          </div>

                        </div>

                      )
                    )}

                  </div>

                </div>

              </div>

            )}

            {/* EDITORIAL */}

            {activeLeftTab === "editorial" && (

              <div className="p-5 lg:p-7">

                <div className="flex items-center gap-3 mb-6">

                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                    📖
                  </div>

                  <div>

                    <h2 className="font-bold">
                      Editorial
                    </h2>

                    <p className={`text-xs ${mutedText}`}>
                      Understand the solution
                    </p>

                  </div>

                </div>

                <Editorial
                  secureUrl={problem.secureUrl}
                  thumbnailUrl={problem.thumbnailUrl}
                  duration={problem.duration}
                />

              </div>

            )}

            {/* SOLUTIONS */}

            {activeLeftTab === "solutions" && (

              <div className="p-5 lg:p-7">

                <div className="mb-6">

                  <h2 className="text-xl font-bold">
                    Solutions
                  </h2>

                  <p className={`text-xs ${mutedText} mt-1`}>
                    Reference implementations
                  </p>

                </div>

                <div className="space-y-5">

                  {problem.referenceSolution?.length > 0 ? (

                    problem.referenceSolution.map(
                      (solution, index) => (

                        <div
                          key={index}
                          className={`rounded-xl border ${borderColor} overflow-hidden`}
                        >

                          <div
                            className={`px-4 py-3 ${
                              isDark
                                ? "bg-slate-900"
                                : "bg-slate-100"
                            } border-b ${borderColor} flex items-center justify-between`}
                          >

                            <span className="text-sm font-semibold">
                              {solution?.language}
                            </span>

                            <span className={`text-xs ${mutedText}`}>
                              Solution {index + 1}
                            </span>

                          </div>

                          <pre className="bg-[#020617] p-4 overflow-x-auto text-xs leading-6 text-slate-300">
                            <code>
                              {solution?.completeCode}
                            </code>
                          </pre>

                        </div>

                      )
                    )

                  ) : (

                    <div className={`text-center py-16 ${mutedText}`}>
                      <div className="text-4xl mb-3">
                        💡
                      </div>

                      <p>
                        Solutions will be available after you solve the problem.
                      </p>
                    </div>

                  )}

                </div>

              </div>

            )}

            {/* SUBMISSIONS */}

            {activeLeftTab === "submissions" && (

              <div className="p-5 lg:p-7">

                <div className="mb-6">

                  <h2 className="text-xl font-bold">
                    My Submissions
                  </h2>

                  <p className={`text-xs ${mutedText} mt-1`}>
                    Track your previous attempts
                  </p>

                </div>

                <SubmissionHistory problemId={problemId} />

              </div>

            )}

            {/* AI */}

            {activeLeftTab === "chatAI" && (

              <div className="p-5 lg:p-7">

                <div className="flex items-center gap-3 mb-6">

                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                    🤖
                  </div>

                  <div>

                    <h2 className="font-bold">
                      CodePlacement AI
                    </h2>

                    <p className={`text-xs ${mutedText}`}>
                      Get hints and understand the problem
                    </p>

                  </div>

                </div>

                <ChatAi problem={problem} />

              </div>

            )}

          </div>

        </section>

        {/* ===================================================
            RIGHT PANEL
        ==================================================== */}

        <section
          className={`w-full lg:w-[54%] xl:w-[56%] flex flex-col min-h-0 ${pageBg}`}
        >

          {/* RIGHT TABS */}

          <div
            className={`h-12 shrink-0 border-b ${borderColor} ${panelBg} flex items-center justify-between px-3`}
          >

            <div className="flex items-center">

              {[
                ["code", "Code"],
                ["testcase", "Testcase"],
                ["result", "Result"],
              ].map(([key, label]) => (

                <button
                  key={key}
                  onClick={() => setActiveRightTab(key)}
                  className={`h-10 px-4 text-xs font-semibold rounded-lg mx-0.5 transition ${
                    activeRightTab === key
                      ? isDark
                        ? "bg-slate-800 text-white"
                        : "bg-slate-200 text-slate-900"
                      : isDark
                      ? "text-slate-500 hover:text-slate-300"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >

                  {key === "code" && "⌘ "}
                  {key === "testcase" && "🧪 "}
                  {key === "result" && "✓ "}

                  {label}

                </button>

              ))}

            </div>

            <div
              className={`hidden sm:flex items-center gap-2 text-xs ${mutedText}`}
            >

              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>

              Ready

            </div>

          </div>

          {/* =================================================
              CODE TAB
          ================================================== */}

          {activeRightTab === "code" && (

            <div className="flex-1 min-h-0 flex flex-col">

              {/* LANGUAGE BAR */}

              <div
                className={`h-12 shrink-0 border-b ${borderColor} ${
                  isDark ? "bg-slate-900/60" : "bg-white"
                } flex items-center justify-between px-3`}
              >

                <div className="flex items-center gap-1">

                  {["javascript", "java", "cpp"].map((lang) => (

                    <button
                      key={lang}
                      onClick={() => handleLanguageChange(lang)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                        selectedLanguage === lang
                          ? "bg-blue-500/15 text-blue-500 border border-blue-500/20"
                          : isDark
                          ? "text-slate-500 hover:text-slate-300 hover:bg-slate-800"
                          : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                      }`}
                    >
                      {languageNames[lang]}
                    </button>

                  ))}

                </div>

                <div className="flex items-center gap-2">

                  <span
                    className={`hidden sm:block text-xs ${mutedText}`}
                  >
                    Ctrl + Enter to run
                  </span>

                  <button
                    onClick={() => {
                      if (editorRef.current) {
                        editorRef.current
                          .getAction(
                            "editor.action.formatDocument"
                          )
                          ?.run();
                      }
                    }}
                    className={`w-8 h-8 rounded-lg transition ${
                      isDark
                        ? "text-slate-500 hover:text-white hover:bg-slate-800"
                        : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                    title="Format Code"
                  >
                    ✨
                  </button>

                </div>

              </div>

              {/* MONACO */}

              <div className="flex-1 min-h-0">

                <Editor
                  height="100%"
                  language={getLanguageForMonaco(selectedLanguage)}
                  value={code}
                  onChange={handleEditorChange}
                  onMount={handleEditorDidMount}
                  theme="vs-dark"
                  options={{
                    fontSize: 14,
                    minimap: {
                      enabled: false,
                    },
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 2,
                    insertSpaces: true,
                    wordWrap: "on",
                    lineNumbers: "on",
                    glyphMargin: false,
                    folding: true,
                    lineDecorationsWidth: 10,
                    lineNumbersMinChars: 3,
                    renderLineHighlight: "line",
                    selectOnLineNumbers: true,
                    roundedSelection: false,
                    readOnly: false,
                    cursorStyle: "line",
                    mouseWheelZoom: true,
                    padding: {
                      top: 15,
                      bottom: 15,
                    },
                    bracketPairColorization: {
                      enabled: true,
                    },
                    smoothScrolling: true,
                    cursorBlinking: "smooth",
                  }}
                />

              </div>

              {/* ACTION BAR */}

              <div
                className={`h-16 shrink-0 border-t ${borderColor} ${panelBg} flex items-center justify-between px-4`}
              >

                <button
                  onClick={() =>
                    setActiveRightTab("testcase")
                  }
                  className={`px-3 py-2 rounded-lg text-xs transition ${
                    isDark
                      ? "text-slate-500 hover:text-white hover:bg-slate-900"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  🖥 Console
                </button>

                <div className="flex items-center gap-2">

                  <button
                    onClick={handleRun}
                    disabled={loading}
                    className={`px-5 py-2 rounded-lg border text-sm font-semibold transition flex items-center gap-2 ${
                      loading
                        ? "border-slate-700 text-slate-500 cursor-not-allowed"
                        : isDark
                        ? "border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
                        : "border-slate-300 text-slate-700 hover:bg-slate-100"
                    }`}
                  >

                    {loading ? (
                      <>
                        <span className="loading loading-spinner loading-xs"></span>
                        Running
                      </>
                    ) : (
                      <>▶ Run</>
                    )}

                  </button>

                  <button
                    onClick={handleSubmitCode}
                    disabled={loading}
                    className={`px-5 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 ${
                      loading
                        ? "bg-blue-600/40 text-blue-200/50 cursor-not-allowed"
                        : "bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/10"
                    }`}
                  >

                    {loading ? (
                      <>
                        <span className="loading loading-spinner loading-xs"></span>
                        Submitting
                      </>
                    ) : (
                      <>
                        Submit
                        <span>→</span>
                      </>
                    )}

                  </button>

                </div>

              </div>

            </div>

          )}

          {/* =================================================
              TESTCASE TAB
          ================================================== */}

          {activeRightTab === "testcase" && (

            <div className="flex-1 overflow-y-auto p-5">

              <div className="max-w-3xl">

                <div className="flex items-center justify-between mb-6">

                  <div>

                    <h2 className="text-xl font-bold">
                      Test Results
                    </h2>

                    <p className={`text-xs ${mutedText} mt-1`}>
                      Run your code against the visible test cases
                    </p>

                  </div>

                  {runResult && (

                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        runResult.success
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-red-500/10 text-red-500"
                      }`}
                    >
                      {runResult.success
                        ? "✓ Passed"
                        : "✕ Failed"}
                    </span>

                  )}

                </div>

                {!runResult ? (

                  <div
                    className={`border border-dashed ${borderColor} rounded-2xl py-20 text-center`}
                  >

                    <div className="text-4xl mb-4">
                      🧪
                    </div>

                    <h3 className="font-semibold">
                      No test results yet
                    </h3>

                    <p className={`text-sm ${mutedText} mt-2`}>
                      Click Run to test your solution.
                    </p>

                    <button
                      onClick={handleRun}
                      className="mt-5 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
                    >
                      ▶ Run Code
                    </button>

                  </div>

                ) : (

                  <div>

                    {runResult.success ? (

                      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 mb-5">

                        <div className="flex items-center gap-4">

                          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-2xl">
                            ✓
                          </div>

                          <div>

                            <h3 className="font-bold text-emerald-500">
                              All test cases passed!
                            </h3>

                            <p className={`text-xs ${mutedText} mt-1`}>
                              Your solution works for all visible cases.
                            </p>

                          </div>

                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-5">

                          <div className={`${cardBg} rounded-xl p-3`}>

                            <p className={`text-xs ${mutedText}`}>
                              Runtime
                            </p>

                            <p className="text-sm font-semibold mt-1">
                              {runResult.runtime} sec
                            </p>

                          </div>

                          <div className={`${cardBg} rounded-xl p-3`}>

                            <p className={`text-xs ${mutedText}`}>
                              Memory
                            </p>

                            <p className="text-sm font-semibold mt-1">
                              {runResult.memory} KB
                            </p>

                          </div>

                        </div>

                      </div>

                    ) : (

                      <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5 mb-5">

                        <div className="flex items-center gap-4">

                          <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center text-2xl">
                            ✕
                          </div>

                          <div>

                            <h3 className="font-bold text-red-500">
                              Test cases failed
                            </h3>

                            <p className={`text-xs ${mutedText} mt-1`}>
                              Check the failed test cases below.
                            </p>

                          </div>

                        </div>

                      </div>

                    )}

                    <div className="space-y-3">

                      {runResult.testCases?.map(
                        (tc, i) => (

                          <div
                            key={i}
                            className={`rounded-xl border ${borderColor} ${cardBg} overflow-hidden`}
                          >

                            <div
                              className={`px-4 py-3 border-b ${borderColor} flex items-center justify-between`}
                            >

                              <span className="text-sm font-semibold">
                                Test Case {i + 1}
                              </span>

                              <span
                                className={`text-xs font-semibold ${
                                  tc.status_id === 3
                                    ? "text-emerald-500"
                                    : "text-red-500"
                                }`}
                              >
                                {tc.status_id === 3
                                  ? "✓ Passed"
                                  : "✕ Failed"}
                              </span>

                            </div>

                            <div className="p-4 grid md:grid-cols-3 gap-3 text-xs">

                              <div>

                                <p className={`${mutedText} mb-1`}>
                                  Input
                                </p>

                                <pre
                                  className={`${inputBg} border ${borderColor} rounded-lg p-3 overflow-x-auto ${secondaryText}`}
                                >
                                  {tc.stdin}
                                </pre>

                              </div>

                              <div>

                                <p className={`${mutedText} mb-1`}>
                                  Expected
                                </p>

                                <pre
                                  className={`${inputBg} border ${borderColor} rounded-lg p-3 overflow-x-auto ${secondaryText}`}
                                >
                                  {tc.expected_output}
                                </pre>

                              </div>

                              <div>

                                <p className={`${mutedText} mb-1`}>
                                  Your Output
                                </p>

                                <pre
                                  className={`${
                                    inputBg
                                  } border rounded-lg p-3 overflow-x-auto ${
                                    tc.status_id === 3
                                      ? "border-emerald-500/20 text-emerald-500"
                                      : "border-red-500/20 text-red-500"
                                  }`}
                                >
                                  {tc.stdout || "No output"}
                                </pre>

                              </div>

                            </div>

                          </div>

                        )
                      )}

                    </div>

                  </div>

                )}

              </div>

            </div>

          )}

          {/* =================================================
              RESULT TAB
          ================================================== */}

          {activeRightTab === "result" && (

            <div className="flex-1 overflow-y-auto p-5">

              <div className="max-w-3xl">

                <div className="mb-6">

                  <h2 className="text-xl font-bold">
                    Submission Result
                  </h2>

                  <p className={`text-xs ${mutedText} mt-1`}>
                    Final evaluation of your submitted solution
                  </p>

                </div>

                {!submitResult ? (

                  <div
                    className={`border border-dashed ${borderColor} rounded-2xl py-20 text-center`}
                  >

                    <div className="text-4xl mb-4">
                      🚀
                    </div>

                    <h3 className="font-semibold">
                      Submit your solution
                    </h3>

                    <p className={`text-sm ${mutedText} mt-2`}>
                      Your submission result will appear here.
                    </p>

                  </div>

                ) : (

                  <div>

                    {submitResult.accepted ? (

                      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 overflow-hidden">

                        <div className="p-7 text-center">

                          <div className="w-20 h-20 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-4xl">
                            🎉
                          </div>

                          <h2 className="text-2xl font-bold text-emerald-500 mt-5">
                            Accepted!
                          </h2>

                          <p className={`text-sm ${mutedText} mt-2`}>
                            Great job! Your solution passed all test cases.
                          </p>

                        </div>

                        <div className="grid grid-cols-3 border-t border-emerald-500/10">

                          <div className="p-5 text-center border-r border-emerald-500/10">

                            <p className={`text-xs ${mutedText}`}>
                              Test Cases
                            </p>

                            <p className="text-lg font-bold mt-1">
                              {submitResult.passedTestCases}/
                              {submitResult.totalTestCases}
                            </p>

                          </div>

                          <div className="p-5 text-center border-r border-emerald-500/10">

                            <p className={`text-xs ${mutedText}`}>
                              Runtime
                            </p>

                            <p className="text-lg font-bold mt-1">
                              {submitResult.runtime} sec
                            </p>

                          </div>

                          <div className="p-5 text-center">

                            <p className={`text-xs ${mutedText}`}>
                              Memory
                            </p>

                            <p className="text-lg font-bold mt-1">
                              {submitResult.memory} KB
                            </p>

                          </div>

                        </div>

                      </div>

                    ) : (

                      <div className="rounded-2xl border border-red-500/20 bg-red-500/5 overflow-hidden">

                        <div className="p-7 text-center">

                          <div className="w-20 h-20 mx-auto rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-4xl">
                            ❌
                          </div>

                          <h2 className="text-2xl font-bold text-red-500 mt-5">
                            {submitResult.error || "Wrong Answer"}
                          </h2>

                          <p className={`text-sm ${mutedText} mt-2`}>
                            Your solution did not pass all test cases.
                          </p>

                        </div>

                        <div className="p-5 border-t border-red-500/10">

                          <div className={`${cardBg} rounded-xl p-4`}>

                            <p className={`text-xs ${mutedText}`}>
                              Test Cases Passed
                            </p>

                            <p className="text-lg font-bold mt-1">
                              {submitResult.passedTestCases}/
                              {submitResult.totalTestCases}
                            </p>

                          </div>

                        </div>

                      </div>

                    )}

                  </div>

                )}

              </div>

            </div>

          )}

        </section>

      </div>

    </div>
  );
};

export default ProblemPage;