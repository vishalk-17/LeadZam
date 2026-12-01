import { useEffect, useState } from "react";
import axiosClient from "../utils/axiosClient";
import { NavLink } from "react-router";
import {
  Video,
  Upload,
  Trash2,
  BookOpen,
  RefreshCw,
  AlertCircle,
  ChevronRight,
  Power,
} from "lucide-react";

const AdminVideo = () => {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Toggle state for each problem
  const [videoStatus, setVideoStatus] = useState({});

  useEffect(() => {
    fetchProblems();
  }, []);

  const fetchProblems = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data } = await axiosClient.get(
        "/problem/getAllProblem"
      );

      setProblems(data);

      // Default all videos OFF
      const initialStatus = {};

      data.forEach((problem) => {
        initialStatus[problem._id] = false;
      });

      setVideoStatus(initialStatus);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Failed to fetch problems"
      );

      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ================= TOGGLE VIDEO =================

  const handleToggle = (id) => {
    setVideoStatus((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // ================= DELETE VIDEO =================

  const handleDelete = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this video?"
      )
    ) {
      return;
    }

    try {
      await axiosClient.delete(`/video/delete/${id}`);

      setProblems((prev) =>
        prev.filter((problem) => problem._id !== id)
      );

      setVideoStatus((prev) => {
        const updated = { ...prev };
        delete updated[id];
        return updated;
      });
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Failed to delete video"
      );

      console.error(err);
    }
  };

  // ================= DIFFICULTY =================

  const getDifficulty = (difficulty) => {
    const value = difficulty?.toLowerCase();

    if (value === "easy") {
      return {
        bg: "bg-emerald-500/10",
        text: "text-emerald-400",
        border: "border-emerald-500/20",
      };
    }

    if (value === "medium") {
      return {
        bg: "bg-yellow-500/10",
        text: "text-yellow-400",
        border: "border-yellow-500/20",
      };
    }

    return {
      bg: "bg-red-500/10",
      text: "text-red-400",
      border: "border-red-500/20",
    };
  };

  // ================= LOADING =================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080d1b] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">

          <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
            <Video
              size={26}
              className="text-blue-400"
            />
          </div>

          <span className="loading loading-spinner loading-md text-blue-500" />

          <p className="text-sm text-slate-500">
            Loading video management...
          </p>

        </div>
      </div>
    );
  }

  // ================= ERROR =================

  if (error) {
    return (
      <div className="min-h-screen bg-[#080d1b] p-5 md:p-8">
        <div className="max-w-7xl mx-auto">

          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

            <div className="flex items-center gap-4">

              <div className="w-11 h-11 rounded-xl bg-red-500/10 flex items-center justify-center">
                <AlertCircle
                  size={22}
                  className="text-red-400"
                />
              </div>

              <div>
                <h3 className="font-semibold text-red-400">
                  Something went wrong
                </h3>

                <p className="text-sm text-slate-400 mt-1">
                  {error}
                </p>
              </div>

            </div>

            <button
              onClick={fetchProblems}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-900 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <RefreshCw size={15} />
              Retry
            </button>

          </div>

        </div>
      </div>
    );
  }

  // ================= MAIN =================

  return (
    <div className="min-h-screen bg-[#080d1b] text-slate-200 p-4 md:p-6">

      <div className="max-w-7xl mx-auto">

        {/* ================= HEADER ================= */}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-8">

          <div className="flex items-center gap-4">

            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/10">
              <Video
                size={25}
                className="text-white"
              />
            </div>

            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white">
                Video Management
              </h1>

              <p className="text-sm text-slate-500 mt-1">
                Upload, enable and manage problem videos
              </p>
            </div>

          </div>

          {/* Total Problems */}

          <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-800 bg-[#0d1425]">

            <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <BookOpen
                size={18}
                className="text-blue-400"
              />
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500">
                Total Problems
              </p>

              <p className="text-lg font-bold text-white">
                {problems.length}
              </p>
            </div>

          </div>

        </div>

        {/* ================= STAT CARDS ================= */}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">

          {/* Problems */}

          <div className="rounded-2xl border border-slate-800 bg-[#0d1425] p-5 hover:border-slate-700 transition">

            <div className="flex items-center justify-between">

              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  Problems
                </p>

                <p className="text-2xl font-bold text-white mt-2">
                  {problems.length}
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <BookOpen
                  size={20}
                  className="text-blue-400"
                />
              </div>

            </div>

          </div>

          {/* Active Videos */}

          <div className="rounded-2xl border border-slate-800 bg-[#0d1425] p-5 hover:border-slate-700 transition">

            <div className="flex items-center justify-between">

              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  Videos Enabled
                </p>

                <p className="text-2xl font-bold text-emerald-400 mt-2">
                  {
                    Object.values(videoStatus).filter(
                      Boolean
                    ).length
                  }
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <Power
                  size={20}
                  className="text-emerald-400"
                />
              </div>

            </div>

          </div>

          {/* Video Management */}

          <div className="rounded-2xl border border-slate-800 bg-[#0d1425] p-5 hover:border-slate-700 transition">

            <div className="flex items-center justify-between">

              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  Video Content
                </p>

                <p className="text-2xl font-bold text-violet-400 mt-2">
                  Manage
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-violet-500/10 flex items-center justify-center">
                <Video
                  size={20}
                  className="text-violet-400"
                />
              </div>

            </div>

          </div>

        </div>

        {/* ================= TABLE CARD ================= */}

        <div className="rounded-2xl border border-slate-800 bg-[#0d1425] overflow-hidden">

          {/* Card Header */}

          <div className="px-5 py-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

            <div>
              <h2 className="text-lg font-semibold text-white">
                Problem Videos
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                Upload and control video visibility
              </p>
            </div>

            <div className="flex items-center gap-2">

              <span className="px-3 py-1.5 rounded-full bg-slate-800 text-xs text-slate-400">
                {problems.length} Problems
              </span>

              <button
                onClick={fetchProblems}
                className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-900 flex items-center justify-center text-slate-500 hover:text-blue-400 hover:border-blue-500/30 transition"
                title="Refresh"
              >
                <RefreshCw size={14} />
              </button>

            </div>

          </div>

          {/* ================= EMPTY ================= */}

          {problems.length === 0 ? (

            <div className="py-16 text-center">

              <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-800 flex items-center justify-center mb-4">
                <Video
                  size={28}
                  className="text-slate-500"
                />
              </div>

              <h3 className="text-lg font-semibold text-white">
                No problems found
              </h3>

              <p className="text-sm text-slate-500 mt-2">
                Create a problem first to manage videos.
              </p>

            </div>

          ) : (

            /* ================= TABLE ================= */

            <div className="overflow-x-auto">

              <table className="w-full min-w-[1050px]">

                <thead>

                  <tr className="border-b border-slate-800 bg-slate-900/40">

                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      #
                    </th>

                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      Problem
                    </th>

                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      Difficulty
                    </th>

                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      Tag
                    </th>

                    <th className="px-5 py-4 text-center text-xs uppercase tracking-wider text-slate-500">
                      Video
                    </th>

                    <th className="px-5 py-4 text-right text-xs uppercase tracking-wider text-slate-500">
                      Actions
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {problems.map((problem, index) => {

                    const difficulty = getDifficulty(
                      problem.difficulty
                    );

                    const isEnabled =
                      videoStatus[problem._id] || false;

                    return (

                      <tr
                        key={problem._id}
                        className="border-b border-slate-800/70 last:border-0 hover:bg-slate-800/30 transition"
                      >

                        {/* Number */}

                        <td className="px-5 py-5">

                          <span className="text-sm text-slate-600 font-mono">
                            {String(index + 1).padStart(
                              2,
                              "0"
                            )}
                          </span>

                        </td>

                        {/* Problem */}

                        <td className="px-5 py-5">

                          <div className="flex items-center gap-3">

                            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/10 flex items-center justify-center flex-shrink-0">
                              <BookOpen
                                size={18}
                                className="text-blue-400"
                              />
                            </div>

                            <div className="min-w-0">

                              <p className="font-semibold text-slate-200 truncate max-w-[330px]">
                                {problem.title}
                              </p>

                              <p className="text-xs text-slate-600 mt-1 font-mono truncate max-w-[300px]">
                                {problem._id}
                              </p>

                            </div>

                          </div>

                        </td>

                        {/* Difficulty */}

                        <td className="px-5 py-5">

                          <span
                            className={`inline-flex px-3 py-1.5 rounded-full border text-xs font-medium ${difficulty.bg} ${difficulty.text} ${difficulty.border}`}
                          >
                            {problem.difficulty}
                          </span>

                        </td>

                        {/* Tag */}

                        <td className="px-5 py-5">

                          <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-400">
                            {problem.tags}
                          </span>

                        </td>

                        {/* ================= TOGGLE ================= */}

                        <td className="px-5 py-5">

                          <div className="flex flex-col items-center gap-1.5">

                            <button
                              type="button"
                              onClick={() =>
                                handleToggle(
                                  problem._id
                                )
                              }
                              className={`relative w-14 h-7 rounded-full border transition-all duration-300 ${
                                isEnabled
                                  ? "bg-emerald-500/20 border-emerald-500/40"
                                  : "bg-slate-800 border-slate-700"
                              }`}
                            >

                              {/* Toggle Circle */}

                              <span
                                className={`absolute top-1 w-5 h-5 rounded-full transition-all duration-300 ${
                                  isEnabled
                                    ? "left-8 bg-emerald-400 shadow-lg shadow-emerald-500/30"
                                    : "left-1 bg-slate-500"
                                }`}
                              />

                            </button>

                            <span
                              className={`text-[10px] font-semibold uppercase tracking-wider ${
                                isEnabled
                                  ? "text-emerald-400"
                                  : "text-slate-600"
                              }`}
                            >
                              {isEnabled
                                ? "Enabled"
                                : "Disabled"}
                            </span>

                          </div>

                        </td>

                        {/* ================= ACTIONS ================= */}

                        <td className="px-5 py-5">

                          <div className="flex justify-end items-center gap-2">

                            {/* Upload */}

                            <NavLink
                              to={`/admin/upload/${problem._id}`}
                              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition shadow-lg shadow-blue-500/10"
                            >
                              <Upload size={15} />

                              <span>
                                Upload
                              </span>

                              <ChevronRight
                                size={14}
                              />
                            </NavLink>

                            {/* Delete */}

                            <button
                              onClick={() =>
                                handleDelete(
                                  problem._id
                                )
                              }
                              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/40 text-red-400 text-sm font-medium transition"
                            >
                              <Trash2 size={15} />

                              <span>
                                Delete
                              </span>
                            </button>

                          </div>

                        </td>

                      </tr>
                    );
                  })}

                </tbody>

              </table>

            </div>
          )}

          {/* ================= FOOTER ================= */}

          {problems.length > 0 && (

            <div className="px-5 py-4 border-t border-slate-800 bg-slate-900/20">

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">

                <p className="text-xs text-slate-500">
                  Showing{" "}
                  <span className="text-slate-300 font-medium">
                    {problems.length}
                  </span>{" "}
                  problems
                </p>

                <p className="text-xs text-slate-600">
                  Green = Video Enabled
                </p>

              </div>

            </div>

          )}

        </div>

      </div>

    </div>
  );
};

export default AdminVideo;