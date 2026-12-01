
import { useState, useEffect } from "react";
import axiosClient from "../utils/axiosClient";

const SubmissionHistory = ({ problemId }) => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSubmission, setSelectedSubmission] = useState(null);

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        setLoading(true);

        const response = await axiosClient.get(
          `/problem/submittedProblem/${problemId}`
        );

        setSubmissions(response.data);
        setError(null);
      } catch (err) {
        setError("Failed to fetch submission history");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchSubmissions();
  }, [problemId]);

  const getStatusConfig = (status) => {
    switch (status?.toLowerCase()) {
      case "accepted":
        return {
          text: "Accepted",
          bg: "bg-emerald-500/10",
          textColor: "text-emerald-400",
          border: "border-emerald-500/20",
          icon: "✓",
        };

      case "wrong":
        return {
          text: "Wrong Answer",
          bg: "bg-red-500/10",
          textColor: "text-red-400",
          border: "border-red-500/20",
          icon: "✕",
        };

      case "error":
        return {
          text: "Error",
          bg: "bg-orange-500/10",
          textColor: "text-orange-400",
          border: "border-orange-500/20",
          icon: "!",
        };

      case "pending":
        return {
          text: "Pending",
          bg: "bg-blue-500/10",
          textColor: "text-blue-400",
          border: "border-blue-500/20",
          icon: "◷",
        };

      default:
        return {
          text: status || "Unknown",
          bg: "bg-slate-500/10",
          textColor: "text-slate-400",
          border: "border-slate-500/20",
          icon: "?",
        };
    }
  };

  const formatMemory = (memory) => {
    if (memory === undefined || memory === null) return "N/A";

    if (memory < 1024) return `${memory} KB`;

    return `${(memory / 1024).toFixed(2)} MB`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";

    return new Date(dateString).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const acceptedCount = submissions.filter(
    (sub) => sub.status?.toLowerCase() === "accepted"
  ).length;

  const successRate =
    submissions.length > 0
      ? Math.round((acceptedCount / submissions.length) * 100)
      : 0;

  if (loading) {
    return (
      <div className="min-h-[500px] flex items-center justify-center bg-[#080d1b]">
        <div className="flex flex-col items-center gap-4">
          <span className="loading loading-spinner loading-lg text-blue-500" />
          <p className="text-sm text-slate-400">
            Loading submission history...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[400px] bg-[#080d1b] p-6">
        <div className="max-w-5xl mx-auto">
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center text-red-400 text-xl">
              !
            </div>

            <div>
              <h3 className="text-red-400 font-semibold">
                Unable to load submissions
              </h3>

              <p className="text-sm text-slate-400 mt-1">{error}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#080d1b] text-slate-200 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/10">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a3 3 0 006 0M9 5h6"
                />
              </svg>
            </div>

            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-white">
                Submission History
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Track your attempts and review submitted solutions
              </p>
            </div>
          </div>

          <div className="px-4 py-2 rounded-xl border border-slate-800 bg-slate-900/60">
            <span className="text-xs text-slate-500">Total Attempts</span>
            <div className="text-xl font-bold text-white">
              {submissions.length}
            </div>
          </div>
        </div>

        {/* Stats */}
        {submissions.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="rounded-2xl border border-slate-800 bg-[#0d1425] p-5">
              <p className="text-xs uppercase tracking-wider text-slate-500">
                Total Submissions
              </p>

              <p className="text-2xl font-bold text-white mt-2">
                {submissions.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0d1425] p-5">
              <p className="text-xs uppercase tracking-wider text-slate-500">
                Accepted
              </p>

              <p className="text-2xl font-bold text-emerald-400 mt-2">
                {acceptedCount}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0d1425] p-5">
              <p className="text-xs uppercase tracking-wider text-slate-500">
                Success Rate
              </p>

              <p className="text-2xl font-bold text-violet-400 mt-2">
                {successRate}%
              </p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {submissions.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0d1425] py-16 px-6 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 mb-5">
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h6l5 5v11a2 2 0 01-2 2z"
                />
              </svg>
            </div>

            <h3 className="text-xl font-semibold text-white">
              No submissions yet
            </h3>

            <p className="text-slate-500 text-sm mt-2 max-w-md mx-auto">
              You haven't submitted any solution for this problem.
              Write your code and submit it to see your history here.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-[#0d1425] overflow-hidden">

            {/* Table Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-white">
                  All Submissions
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  Review your previous attempts
                </p>
              </div>

              <span className="text-xs text-slate-500">
                {submissions.length} records
              </span>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/40">
                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      #
                    </th>

                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      Language
                    </th>

                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      Status
                    </th>

                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      Runtime
                    </th>

                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      Memory
                    </th>

                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      Test Cases
                    </th>

                    <th className="px-5 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                      Submitted
                    </th>

                    <th className="px-5 py-4 text-right text-xs uppercase tracking-wider text-slate-500">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {submissions.map((sub, index) => {
                    const status = getStatusConfig(sub.status);

                    return (
                      <tr
                        key={sub._id}
                        className="border-b border-slate-800/70 last:border-0 hover:bg-slate-800/30 transition"
                      >
                        <td className="px-5 py-4 text-sm text-slate-500">
                          {String(index + 1).padStart(2, "0")}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center">
                              <span className="text-xs font-bold text-blue-400">
                                {sub.language?.slice(0, 2).toUpperCase() ||
                                  "CO"}
                              </span>
                            </div>

                            <span className="font-mono text-sm text-slate-300">
                              {sub.language || "Unknown"}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium ${status.bg} ${status.textColor} ${status.border}`}
                          >
                            <span className="font-bold">
                              {status.icon}
                            </span>

                            {status.text}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="font-mono text-sm text-slate-400">
                            {sub.runtime ?? "N/A"}
                            {sub.runtime != null && "s"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="font-mono text-sm text-slate-400">
                            {formatMemory(sub.memory)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">
                              {sub.testCasesPassed ?? 0}
                            </span>

                            <span className="text-slate-600">/</span>

                            <span className="text-sm text-slate-500">
                              {sub.testCasesTotal ?? 0}
                            </span>
                          </div>

                          {sub.testCasesTotal > 0 && (
                            <div className="w-20 h-1 bg-slate-800 rounded-full mt-2 overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{
                                  width: `${
                                    ((sub.testCasesPassed || 0) /
                                      sub.testCasesTotal) *
                                    100
                                  }%`,
                                }}
                              />
                            </div>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm text-slate-400 whitespace-nowrap">
                            {formatDate(sub.createdAt)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() => setSelectedSubmission(sub)}
                            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 text-sm text-slate-300 hover:bg-blue-500/10 hover:border-blue-500/30 hover:text-blue-400 transition"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1.8"
                                d="M15 10l4.55-2.275A1 1 0 0121 8.618v6.764a1 1 0 01-1.45.894L15 14M5 19h8a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                              />
                            </svg>

                            View Code
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-4 border-t border-slate-800 bg-slate-900/20">
              <p className="text-xs text-slate-500">
                Showing{" "}
                <span className="text-slate-300 font-medium">
                  {submissions.length}
                </span>{" "}
                submission{submissions.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Code Modal */}
      {selectedSubmission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedSubmission(null)}
        >
          <div
            className="w-full max-w-5xl max-h-[90vh] rounded-2xl border border-slate-700 bg-[#0b1220] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-white">
                    Submission Details
                  </h3>

                  {(() => {
                    const status = getStatusConfig(
                      selectedSubmission.status
                    );

                    return (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs ${status.bg} ${status.textColor} ${status.border}`}
                      >
                        {status.icon} {status.text}
                      </span>
                    );
                  })()}
                </div>

                <p className="text-xs text-slate-500 mt-1">
                  {selectedSubmission.language} •{" "}
                  {formatDate(selectedSubmission.createdAt)}
                </p>
              </div>

              <button
                onClick={() => setSelectedSubmission(null)}
                className="w-9 h-9 rounded-lg border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-5 border-b border-slate-800">
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  Language
                </p>

                <p className="text-sm font-mono text-white mt-1">
                  {selectedSubmission.language || "N/A"}
                </p>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  Runtime
                </p>

                <p className="text-sm font-mono text-white mt-1">
                  {selectedSubmission.runtime ?? "N/A"}
                  {selectedSubmission.runtime != null && "s"}
                </p>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  Memory
                </p>

                <p className="text-sm font-mono text-white mt-1">
                  {formatMemory(selectedSubmission.memory)}
                </p>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  Test Cases
                </p>

                <p className="text-sm font-mono text-white mt-1">
                  {selectedSubmission.testCasesPassed ?? 0}/
                  {selectedSubmission.testCasesTotal ?? 0}
                </p>
              </div>
            </div>

            {/* Error */}
            {selectedSubmission.errorMessage && (
              <div className="px-5 pt-5">
                <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-red-400 font-bold">!</span>

                    <span className="text-sm font-semibold text-red-400">
                      Error Message
                    </span>
                  </div>

                  <p className="text-sm text-red-300/80 font-mono whitespace-pre-wrap">
                    {selectedSubmission.errorMessage}
                  </p>
                </div>
              </div>
            )}

            {/* Code */}
            <div className="p-5">
              <div className="rounded-xl overflow-hidden border border-slate-800">

                <div className="px-4 py-3 bg-[#111827] border-b border-slate-800 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />

                  <span className="ml-2 text-xs text-slate-500 font-mono">
                    solution.
                    {selectedSubmission.language === "java"
                      ? "java"
                      : selectedSubmission.language === "c++"
                      ? "cpp"
                      : "js"}
                  </span>
                </div>

                <pre className="p-5 bg-[#080c15] text-slate-300 text-sm leading-6 font-mono overflow-auto max-h-[400px]">
                  <code>
                    {selectedSubmission.code || "// No code available"}
                  </code>
                </pre>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedSubmission(null)}
                className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium text-white transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubmissionHistory;

