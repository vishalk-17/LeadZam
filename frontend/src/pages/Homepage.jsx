
import { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import axiosClient from "../utils/axiosClient";
import { logoutUser } from "../authSlice";

function Homepage() {
  const location = useLocation();

  // Different pages
  if (location.pathname === "/contests") {
    return <ContestsPage />;
  }

  if (location.pathname === "/leaderboard") {
    return <LeaderboardPage />;
  }

  return <ProblemsPage />;
}


/* ============================================================
   COMMON NAVBAR
============================================================ */

function Navbar() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const handleLogout = () => {
    dispatch(logoutUser());
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-800 bg-[#0b1020]/95 text-white shadow-lg backdrop-blur-xl">

      <div className="mx-auto flex h-[72px] max-w-[1450px] items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* LOGO */}

        <NavLink
          to="/"
          className="flex items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg shadow-blue-500/20">

            <span className="font-mono text-sm font-black">
              {"</>"}
            </span>

          </div>

          <div>
            <div className="text-xl font-bold tracking-tight">
              Code<span className="text-blue-400">Placement</span>
            </div>

            <div className="hidden text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-500 sm:block">
              Code • Learn • Place
            </div>
          </div>
        </NavLink>


        {/* NAVIGATION */}

        <div className="hidden items-center gap-8 md:flex">

          <NavItem
            to="/"
            label="Problems"
          />

          <NavItem
            to="/contests"
            label="Contests"
          />

          <NavItem
            to="/leaderboard"
            label="Leaderboard"
          />

        </div>


        {/* PROFILE */}

        <div className="dropdown dropdown-end">

          <div
            tabIndex={0}
            role="button"
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-2 py-2 transition hover:border-slate-600"
          >

            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 text-sm font-bold">
              {user?.firstName
                ?.charAt(0)
                ?.toUpperCase() || "U"}
            </div>

            <div className="hidden text-left sm:block">

              <p className="max-w-[100px] truncate text-sm font-semibold">
                {user?.firstName || "User"}
              </p>

              <p className="text-[10px] text-slate-500">
                {user?.role === "admin"
                  ? "Administrator"
                  : "Developer"}
              </p>

            </div>

            <svg
              className="mr-1 h-4 w-4 text-slate-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="m19 9-7 7-7-7"
              />
            </svg>

          </div>


          <ul
            tabIndex={0}
            className="menu dropdown-content mt-3 w-56 rounded-2xl border border-slate-200 bg-white p-2 text-slate-700 shadow-2xl"
          >

            <li>
              <div className="pointer-events-none flex items-center gap-3 py-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600">
                  {user?.firstName
                    ?.charAt(0)
                    ?.toUpperCase() || "U"}
                </div>

                <div className="min-w-0">

                  <p className="truncate font-semibold">
                    {user?.firstName || "User"}
                  </p>

                  <p className="truncate text-xs text-slate-400">
                    {user?.emailId || "Welcome"}
                  </p>

                </div>

              </div>
            </li>

            <div className="divider my-1" />

            {user?.role === "admin" && (
              <li>
                <NavLink to="/admin">
                  ⚙️ Admin Dashboard
                </NavLink>
              </li>
            )}

            <li>
              <button
                onClick={handleLogout}
                className="text-red-500 hover:bg-red-50"
              >
                ↪ Logout
              </button>
            </li>

          </ul>

        </div>

      </div>
    </nav>
  );
}


/* ============================================================
   NAV ITEM
============================================================ */

function NavItem({ to, label }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `relative text-sm font-semibold transition ${
          isActive
            ? "text-white"
            : "text-slate-400 hover:text-white"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {label}

          {isActive && (
            <span className="absolute -bottom-[25px] left-0 h-[2px] w-full rounded-full bg-blue-500" />
          )}
        </>
      )}
    </NavLink>
  );
}


/* ============================================================
   PROBLEMS PAGE
============================================================ */

function ProblemsPage() {
  const { user } = useSelector((state) => state.auth);

  const [problems, setProblems] = useState([]);
  const [solvedProblems, setSolvedProblems] = useState([]);

  const [filters, setFilters] = useState({
    difficulty: "all",
    tag: "all",
    status: "all",
  });

  const [search, setSearch] = useState("");


  /* FETCH PROBLEMS */

  useEffect(() => {

    const fetchProblems = async () => {
      try {

        const { data } = await axiosClient.get(
          "/problem/getAllProblem"
        );

        setProblems(
          Array.isArray(data) ? data : []
        );

      } catch (error) {
        console.error(
          "Error fetching problems:",
          error
        );
      }
    };


    const fetchSolvedProblems = async () => {
      try {

        const { data } = await axiosClient.get(
          "/problem/problemSolvedByUser"
        );

        setSolvedProblems(
          Array.isArray(data) ? data : []
        );

      } catch (error) {

        console.error(
          "Error fetching solved problems:",
          error
        );

        setSolvedProblems([]);

      }
    };


    fetchProblems();

    if (user) {
      fetchSolvedProblems();
    }

  }, [user]);


  const isSolved = (id) => {
    return solvedProblems.some(
      (problem) => problem._id === id
    );
  };


  /* COUNTS */

  const totalProblems = problems.length;

  const solvedCount = solvedProblems.length;

  const easyCount = problems.filter(
    (p) => p.difficulty === "easy"
  ).length;

  const mediumCount = problems.filter(
    (p) => p.difficulty === "medium"
  ).length;

  const hardCount = problems.filter(
    (p) => p.difficulty === "hard"
  ).length;


  const progress =
    totalProblems > 0
      ? Math.min(
          (solvedCount / totalProblems) * 100,
          100
        )
      : 0;


  /* FILTER */

  const filteredProblems = useMemo(() => {

    return problems.filter((problem) => {

      const difficultyMatch =
        filters.difficulty === "all" ||
        problem.difficulty === filters.difficulty;


      const tagMatch =
        filters.tag === "all" ||
        problem.tags === filters.tag;


      const statusMatch =
        filters.status === "all" ||
        (filters.status === "solved" &&
          isSolved(problem._id)) ||
        (filters.status === "unsolved" &&
          !isSolved(problem._id));


      const searchMatch =
        problem.title
          ?.toLowerCase()
          .includes(search.toLowerCase());


      return (
        difficultyMatch &&
        tagMatch &&
        statusMatch &&
        searchMatch
      );

    });

  }, [
    problems,
    solvedProblems,
    filters,
    search
  ]);


  return (
    <div className="min-h-screen bg-[#f5f7fb]">

      <Navbar />


      <main className="mx-auto max-w-[1450px] px-4 py-6 sm:px-6 lg:px-8">


        {/* HERO */}

        <section className="relative mb-6 overflow-hidden rounded-[28px] bg-[#0b1020] shadow-2xl">

          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />

          <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-violet-600/10 blur-3xl" />


          <div className="relative grid gap-8 px-6 py-9 sm:px-10 lg:grid-cols-[1fr_350px] lg:px-12">

            <div className="flex flex-col justify-center">

              <div className="mb-4 w-fit rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1.5 text-xs text-blue-300">
                🚀 Coding Practice Platform
              </div>


              <h1 className="text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">

                Practice smarter.
                <br />

                <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-violet-400 bg-clip-text text-transparent">
                  Crack your placement.
                </span>

              </h1>


              <p className="mt-4 max-w-xl text-sm leading-6 text-slate-400 sm:text-base">
                Master Data Structures & Algorithms
                with coding problems designed for
                placement preparation.
              </p>


              <a
                href="#problems"
                className="mt-6 w-fit rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
              >
                Start Practicing →
              </a>

            </div>


            {/* PROGRESS */}

            <div className="rounded-3xl border border-slate-700 bg-slate-800/60 p-6">

              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                Your Progress
              </p>

              <h3 className="mt-1 text-lg font-bold text-white">
                Keep going 🚀
              </h3>


              <div className="relative mx-auto my-6 flex h-40 w-40 items-center justify-center">

                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(
                      #3b82f6 ${progress}%,
                      #1e293b ${progress}% 100%
                    )`,
                  }}
                />

                <div className="absolute inset-[8px] flex flex-col items-center justify-center rounded-full bg-[#111827]">

                  <span className="text-3xl font-black text-white">
                    {Math.round(progress)}%
                  </span>

                  <span className="text-xs text-slate-500">
                    completed
                  </span>

                </div>

              </div>


              <div className="flex justify-between text-xs">

                <span className="text-green-400">
                  ● Easy {easyCount}
                </span>

                <span className="text-yellow-400">
                  ● Medium {mediumCount}
                </span>

                <span className="text-red-400">
                  ● Hard {hardCount}
                </span>

              </div>

            </div>

          </div>

        </section>


        {/* STATS */}

        <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-4">

          <Stat
            icon="▦"
            title="Problems"
            value={totalProblems}
            desc="Available"
            cls="bg-blue-50 text-blue-600"
          />

          <Stat
            icon="✓"
            title="Solved"
            value={solvedCount}
            desc={`${Math.round(progress)}% completed`}
            cls="bg-green-50 text-green-600"
          />

          <Stat
            icon="🔥"
            title="Streak"
            value="0"
            desc="Days active"
            cls="bg-orange-50 text-orange-600"
          />

          <Stat
            icon="🏆"
            title="Rank"
            value="#—"
            desc="Keep solving"
            cls="bg-violet-50 text-violet-600"
          />

        </div>


        {/* PROBLEMS */}

        <section id="problems">

          <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">

            <div>

              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-blue-600">
                Problem Set
              </p>

              <h2 className="text-2xl font-black text-slate-900 sm:text-3xl">
                Sharpen your coding skills
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Solve problems and prepare for your
                technical interviews.
              </p>

            </div>


            <div className="relative w-full lg:w-80">

              <span className="absolute left-4 top-1/2 -translate-y-1/2">
                🔍
              </span>

              <input
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Search problems..."
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />

            </div>

          </div>


          {/* FILTER BAR */}

          <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">

            <Filter
              active={filters.status === "all"}
              onClick={() =>
                setFilters({
                  ...filters,
                  status: "all",
                })
              }
            >
              All
            </Filter>

            <Filter
              active={filters.status === "solved"}
              onClick={() =>
                setFilters({
                  ...filters,
                  status: "solved",
                })
              }
            >
              ✓ Solved
            </Filter>

            <Filter
              active={filters.status === "unsolved"}
              onClick={() =>
                setFilters({
                  ...filters,
                  status: "unsolved",
                })
              }
            >
              Unsolved
            </Filter>


            <select
              value={filters.difficulty}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  difficulty: e.target.value,
                })
              }
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium outline-none"
            >
              <option value="all">
                All Difficulties
              </option>
              <option value="easy">
                Easy
              </option>
              <option value="medium">
                Medium
              </option>
              <option value="hard">
                Hard
              </option>
            </select>


            <select
              value={filters.tag}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  tag: e.target.value,
                })
              }
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium outline-none"
            >
              <option value="all">
                All Topics
              </option>
              <option value="array">
                Array
              </option>
              <option value="linkedList">
                Linked List
              </option>
              <option value="graph">
                Graph
              </option>
              <option value="dp">
                Dynamic Programming
              </option>
            </select>


            <span className="ml-auto text-sm text-slate-400">
              <b className="text-slate-800">
                {filteredProblems.length}
              </b>{" "}
              problems
            </span>

          </div>


          {/* PROBLEM TABLE */}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="hidden grid-cols-[70px_1fr_140px_150px_120px] border-b bg-slate-50 px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 md:grid">

              <span>#</span>
              <span>Problem</span>
              <span>Difficulty</span>
              <span>Topic</span>
              <span>Status</span>

            </div>


            {filteredProblems.length === 0 ? (
              <Empty />
            ) : (

              filteredProblems.map(
                (problem, index) => {

                  const solved = isSolved(
                    problem._id
                  );

                  return (
                    <NavLink
                      key={problem._id}
                      to={`/problem/${problem._id}`}
                      className="group block border-b border-slate-100 transition hover:bg-blue-50/30"
                    >

                      {/* DESKTOP */}

                      <div className="hidden grid-cols-[70px_1fr_140px_150px_120px] items-center px-6 py-5 md:grid">

                        <span className="font-mono text-xs text-slate-400">
                          {String(index + 1).padStart(2, "0")}
                        </span>


                        <div>

                          <div className="flex items-center gap-2">

                            {solved && (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-600">
                                ✓
                              </span>
                            )}

                            <h3 className="font-semibold text-slate-800 group-hover:text-blue-600">
                              {problem.title}
                            </h3>

                          </div>

                          <p className="mt-1 text-xs text-slate-400">
                            Solve this problem →
                          </p>

                        </div>


                        <DifficultyBadge
                          difficulty={problem.difficulty}
                        />


                        <span className="w-fit rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold capitalize text-slate-600">
                          {problem.tags}
                        </span>


                        {solved ? (
                          <span className="font-semibold text-green-600">
                            ● Solved
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            ● Unsolved
                          </span>
                        )}

                      </div>


                      {/* MOBILE */}

                      <div className="flex items-center gap-3 px-4 py-5 md:hidden">

                        <span className="font-mono text-xs text-slate-400">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <div className="min-w-0 flex-1">

                          <h3 className="truncate font-semibold text-slate-800 group-hover:text-blue-600">
                            {problem.title}
                          </h3>

                          <div className="mt-2 flex gap-2">

                            <DifficultyBadge
                              difficulty={problem.difficulty}
                            />

                            <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] capitalize text-slate-500">
                              {problem.tags}
                            </span>

                          </div>

                        </div>

                        <span className="text-slate-300">
                          →
                        </span>

                      </div>

                    </NavLink>
                  );
                }
              )

            )}

          </div>

        </section>

      </main>

      <Footer />

    </div>
  );
}


/* ============================================================
   CONTESTS PAGE
============================================================ */

function ContestsPage() {

  const contests = [
    {
      id: 1,
      title: "CodePlacement Weekly #1",
      date: "Sep 20, 2026",
      time: "08:00 PM",
      duration: "90 Minutes",
      problems: 4,
      participants: 128,
      status: "Upcoming",
    },
    {
      id: 2,
      title: "DSA Sprint Challenge",
      date: "Sep 27, 2026",
      time: "07:00 PM",
      duration: "120 Minutes",
      problems: 5,
      participants: 245,
      status: "Upcoming",
    },
    {
      id: 3,
      title: "Placement Preparation Contest",
      date: "Oct 04, 2026",
      time: "06:00 PM",
      duration: "90 Minutes",
      problems: 4,
      participants: 312,
      status: "Upcoming",
    },
  ];


  return (
    <div className="min-h-screen bg-[#f5f7fb]">

      <Navbar />

      <main className="mx-auto max-w-[1250px] px-4 py-8 sm:px-6 lg:px-8">

        {/* HERO */}

        <section className="relative mb-8 overflow-hidden rounded-[28px] bg-[#0b1020] px-6 py-10 text-white shadow-2xl sm:px-10">

          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />

          <div className="relative">

            <div className="mb-3 text-sm font-semibold text-blue-400">
              ⚡ COMPETE • LEARN • WIN
            </div>

            <h1 className="text-3xl font-black sm:text-4xl">
              Coding Contests
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
              Challenge yourself, compete with other
              developers and improve your problem-solving
              speed.
            </p>

          </div>

        </section>


        {/* CONTEST TABS */}

        <div className="mb-5 flex gap-2">

          <button className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">
            Upcoming
          </button>

          <button className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-500 shadow-sm">
            Past Contests
          </button>

        </div>


        {/* CONTEST CARDS */}

        <div className="grid gap-5">

          {contests.map((contest) => (

            <div
              key={contest.id}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >

              <div className="flex flex-col gap-5 p-6 lg:flex-row lg:items-center lg:justify-between">

                {/* LEFT */}

                <div className="flex gap-5">

                  <div className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-2xl text-white shadow-lg sm:flex">
                    🏆
                  </div>

                  <div>

                    <div className="mb-2 flex flex-wrap items-center gap-2">

                      <span className="rounded-full bg-green-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-green-600">
                        {contest.status}
                      </span>

                      <span className="text-xs text-slate-400">
                        Contest #{contest.id}
                      </span>

                    </div>

                    <h2 className="text-xl font-bold text-slate-900">
                      {contest.title}
                    </h2>

                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">

                      <span>
                        📅 {contest.date}
                      </span>

                      <span>
                        🕐 {contest.time}
                      </span>

                      <span>
                        ⏱️ {contest.duration}
                      </span>

                    </div>

                  </div>

                </div>


                {/* RIGHT */}

                <div className="flex items-center justify-between gap-6 lg:justify-end">

                  <div className="text-center">

                    <p className="text-lg font-bold text-slate-800">
                      {contest.problems}
                    </p>

                    <p className="text-[10px] uppercase tracking-wider text-slate-400">
                      Problems
                    </p>

                  </div>

                  <div className="text-center">

                    <p className="text-lg font-bold text-slate-800">
                      {contest.participants}
                    </p>

                    <p className="text-[10px] uppercase tracking-wider text-slate-400">
                      Participants
                    </p>

                  </div>

                  <button className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500">
                    Register
                  </button>

                </div>

              </div>

            </div>

          ))}

        </div>


        {/* HOW IT WORKS */}

        <section className="mt-10">

          <h2 className="mb-5 text-xl font-bold text-slate-900">
            How contests work
          </h2>

          <div className="grid gap-4 md:grid-cols-3">

            <ContestInfo
              number="01"
              icon="📝"
              title="Register"
              text="Join an upcoming contest before it starts."
            />

            <ContestInfo
              number="02"
              icon="💻"
              title="Solve"
              text="Solve coding problems within the given time."
            />

            <ContestInfo
              number="03"
              icon="🏆"
              title="Climb Rank"
              text="Earn points and improve your leaderboard rank."
            />

          </div>

        </section>

      </main>

      <Footer />

    </div>
  );
}


/* ============================================================
   CONTEST INFO
============================================================ */

function ContestInfo({
  number,
  icon,
  title,
  text,
}) {

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <div className="mb-4 flex items-center justify-between">

        <span className="font-mono text-xs text-slate-300">
          {number}
        </span>

        <span className="text-2xl">
          {icon}
        </span>

      </div>

      <h3 className="font-bold text-slate-900">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-slate-400">
        {text}
      </p>

    </div>
  );
}


/* ============================================================
   LEADERBOARD PAGE
============================================================ */

function LeaderboardPage() {

  const leaderboard = [
    {
      rank: 1,
      name: "Rahul Sharma",
      username: "rahul_dev",
      solved: 87,
      points: 9850,
      streak: 24,
    },
    {
      rank: 2,
      name: "Priya Singh",
      username: "priya_codes",
      solved: 82,
      points: 9240,
      streak: 18,
    },
    {
      rank: 3,
      name: "Aman Kumar",
      username: "aman_dsa",
      solved: 76,
      points: 8810,
      streak: 15,
    },
    {
      rank: 4,
      name: "Vishal Kumar",
      username: "vishal_code",
      solved: 68,
      points: 7950,
      streak: 12,
    },
    {
      rank: 5,
      name: "Aditya Verma",
      username: "aditya_dev",
      solved: 63,
      points: 7420,
      streak: 10,
    },
    {
      rank: 6,
      name: "Neha Gupta",
      username: "neha_codes",
      solved: 58,
      points: 6950,
      streak: 8,
    },
    {
      rank: 7,
      name: "Rohit Raj",
      username: "rohit_dsa",
      solved: 54,
      points: 6410,
      streak: 7,
    },
  ];


  return (
    <div className="min-h-screen bg-[#f5f7fb]">

      <Navbar />


      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">

        {/* HERO */}

        <section className="mb-8 rounded-[28px] bg-[#0b1020] px-6 py-10 text-white shadow-2xl sm:px-10">

          <p className="mb-3 text-sm font-semibold text-yellow-400">
            🏆 TOP CODERS
          </p>

          <h1 className="text-3xl font-black sm:text-4xl">
            Leaderboard
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
            See where you stand among CodePlacement
            developers. Solve more problems and climb
            the rankings.
          </p>

        </section>


        {/* TOP 3 */}

        <div className="mb-8 grid gap-4 md:grid-cols-3">

          {/* SECOND */}

          <Podium
            rank="2"
            name={leaderboard[1].name}
            points={leaderboard[1].points}
            solved={leaderboard[1].solved}
            icon="🥈"
          />

          {/* FIRST */}

          <Podium
            rank="1"
            name={leaderboard[0].name}
            points={leaderboard[0].points}
            solved={leaderboard[0].solved}
            icon="🥇"
            first
          />

          {/* THIRD */}

          <Podium
            rank="3"
            name={leaderboard[2].name}
            points={leaderboard[2].points}
            solved={leaderboard[2].solved}
            icon="🥉"
          />

        </div>


        {/* LEADERBOARD */}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-5">

            <div>

              <h2 className="font-bold text-slate-900">
                Global Rankings
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Top developers on CodePlacement
              </p>

            </div>

            <select className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500 outline-none">
              <option>All Time</option>
              <option>This Month</option>
              <option>This Week</option>
            </select>

          </div>


          {/* HEADER */}

          <div className="hidden grid-cols-[80px_1fr_120px_120px_100px] border-b bg-slate-50 px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 md:grid">

            <span>Rank</span>
            <span>Developer</span>
            <span>Solved</span>
            <span>Points</span>
            <span>Streak</span>

          </div>


          {leaderboard.map((person) => (

            <div
              key={person.rank}
              className="grid grid-cols-[50px_1fr_auto] items-center gap-3 border-b border-slate-100 px-5 py-5 transition hover:bg-blue-50/30 md:grid-cols-[80px_1fr_120px_120px_100px] md:px-6"
            >

              {/* RANK */}

              <div className="font-bold">

                {person.rank <= 3 ? (
                  <span className="text-xl">
                    {person.rank === 1
                      ? "🥇"
                      : person.rank === 2
                      ? "🥈"
                      : "🥉"}
                  </span>
                ) : (
                  <span className="text-sm text-slate-400">
                    #{person.rank}
                  </span>
                )}

              </div>


              {/* USER */}

              <div className="flex items-center gap-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 font-bold text-white">
                  {person.name.charAt(0)}
                </div>

                <div>

                  <p className="font-semibold text-slate-800">
                    {person.name}
                  </p>

                  <p className="text-xs text-slate-400">
                    @{person.username}
                  </p>

                </div>

              </div>


              {/* SOLVED */}

              <div className="hidden md:block">

                <p className="font-bold text-slate-800">
                  {person.solved}
                </p>

                <p className="text-[10px] text-slate-400">
                  problems
                </p>

              </div>


              {/* POINTS */}

              <div className="hidden md:block">

                <span className="font-bold text-blue-600">
                  {person.points.toLocaleString()}
                </span>

              </div>


              {/* STREAK */}

              <div>

                <span className="rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-600">
                  🔥 {person.streak}
                </span>

              </div>

            </div>

          ))}

        </div>

      </main>

      <Footer />

    </div>
  );
}


/* ============================================================
   PODIUM
============================================================ */

function Podium({
  rank,
  name,
  points,
  solved,
  icon,
  first,
}) {

  return (
    <div
      className={`rounded-2xl border p-6 text-center shadow-sm ${
        first
          ? "border-blue-200 bg-gradient-to-b from-blue-50 to-white md:-translate-y-3"
          : "border-slate-200 bg-white"
      }`}
    >

      <div className="text-4xl">
        {icon}
      </div>

      <div className="mt-3 text-xs font-bold uppercase tracking-widest text-slate-400">
        Rank #{rank}
      </div>

      <h3 className="mt-2 text-lg font-bold text-slate-900">
        {name}
      </h3>

      <div className="mt-4 flex justify-center gap-6">

        <div>

          <p className="font-black text-blue-600">
            {points.toLocaleString()}
          </p>

          <p className="text-[10px] uppercase text-slate-400">
            Points
          </p>

        </div>

        <div>

          <p className="font-black text-slate-800">
            {solved}
          </p>

          <p className="text-[10px] uppercase text-slate-400">
            Solved
          </p>

        </div>

      </div>

    </div>
  );
}


/* ============================================================
   STAT
============================================================ */

function Stat({
  icon,
  title,
  value,
  desc,
  cls,
}) {

  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">

      <div className="flex items-start justify-between">

        <div>

          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-black text-slate-900">
            {value}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {desc}
          </p>

        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg ${cls}`}
        >
          {icon}
        </div>

      </div>

    </div>
  );
}


/* ============================================================
   FILTER
============================================================ */

function Filter({
  active,
  onClick,
  children,
}) {

  return (
    <button
      onClick={onClick}
      className={`h-10 rounded-xl px-4 text-xs font-semibold transition ${
        active
          ? "bg-slate-900 text-white shadow-md"
          : "bg-slate-50 text-slate-500 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}


/* ============================================================
   DIFFICULTY
============================================================ */

function DifficultyBadge({ difficulty }) {

  const type = difficulty?.toLowerCase();

  const config = {

    easy: {
      text: "Easy",
      cls: "border-green-100 bg-green-50 text-green-600",
    },

    medium: {
      text: "Medium",
      cls: "border-yellow-100 bg-yellow-50 text-yellow-600",
    },

    hard: {
      text: "Hard",
      cls: "border-red-100 bg-red-50 text-red-600",
    },

  };


  const current = config[type] || {
    text: difficulty || "Unknown",
    cls: "border-slate-100 bg-slate-50 text-slate-500",
  };


  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${current.cls}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {current.text}
    </span>
  );
}


/* ============================================================
   EMPTY
============================================================ */

function Empty() {

  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">

      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100 text-3xl">
        🔎
      </div>

      <h3 className="text-lg font-bold text-slate-800">
        No problems found
      </h3>

      <p className="mt-2 text-sm text-slate-400">
        Try changing your search or filters.
      </p>

    </div>
  );
}


/* ============================================================
   FOOTER
============================================================ */

function Footer() {

  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">

      <div className="mx-auto flex max-w-[1450px] flex-col items-center justify-between gap-3 px-6 py-7 text-sm text-slate-400 sm:flex-row">

        <div className="flex items-center gap-2">

          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 font-mono text-[9px] font-bold text-white">
            {"</>"}
          </div>

          <span className="font-semibold text-slate-600">
            CodePlacement
          </span>

        </div>

        <p>
          Practice • Compete • Get Placed 🚀
        </p>

      </div>

    </footer>
  );
}


export default Homepage;

