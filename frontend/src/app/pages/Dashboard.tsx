import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useDocuments } from "../contexts/DocumentContext";
import { Navigation } from "../components/Navigation";
import { FileText, BookOpen, Settings, Tag, Clock3 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  documentsService,
  type DashboardStats,
} from "../../services/documents.service";

export function Dashboard() {
  const { user } = useAuth();
  const { documents } = useDocuments();
  const navigate = useNavigate();
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(
    null,
  );
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate("/login");
    }
  }, [user, navigate]);

  useEffect(() => {
    const loadDashboardStats = async () => {
      try {
        setStatsLoading(true);
        const stats = await documentsService.getDashboardStats();
        setDashboardStats(stats);
      } catch (error) {
        console.error("Error loading dashboard stats:", error);
      } finally {
        setStatsLoading(false);
      }
    };

    if (user) {
      loadDashboardStats();
    }
  }, [user]);

  if (!user) return null;

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "No activity yet";
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <style>
        {`
          @layer base {
            .dashboard-welcome__subtitle,
            .dashboard-action__description {
              margin-block-end: 0 !important;
            }

            .dashboard-action__title {
              font-size: var(--font-size-body) !important;
              font-weight: var(--font-weight-semibold) !important;
            }
          }
        `}
      </style>
      <Navigation />

      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-8">
        {/* Welcome Section */}
        <section className="dashboard-welcome rounded-2xl bg-primary p-8 text-primary-foreground shadow-xl">
          <h1 className="mb-2 text-heading-1 font-bold">
            Welcome back, {user.name}!
          </h1>
          <p className="dashboard-welcome__subtitle text-body text-white">
            Ready to continue your reading journey?
          </p>
        </section>

        {/* Stats Grid */}
        <section className="grid auto-rows-fr grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex h-full flex-col items-start gap-3 rounded-xl bg-white p-6 shadow-lg">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100">
              <FileText className="text-blue-600" size={24} />
            </div>
            <div className="max-w-full break-words text-[1.75rem] font-bold leading-tight text-gray-800">
              {statsLoading ? "..." : dashboardStats?.totalDocuments}
            </div>
            <div className="text-[1rem] font-normal text-gray-600">
              Total Documents
            </div>
          </div>

          <div className="flex h-full flex-col items-start gap-3 rounded-xl bg-white p-6 shadow-lg">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100">
              <BookOpen className="text-green-600" size={24} />
            </div>
            <div className="max-w-full break-words text-[1.75rem] font-bold leading-tight text-gray-800">
              {statsLoading ? "..." : dashboardStats?.totalWords}
            </div>
            <div className="text-[1rem] font-normal text-gray-600">
              Total Words Count
            </div>
          </div>

          <div className="flex h-full flex-col items-start gap-3 rounded-xl bg-white p-6 shadow-lg">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
              <Tag className="text-purple-600" size={24} />
            </div>
            <div className="max-w-full break-words text-[1.75rem] font-bold leading-tight text-gray-800">
              {statsLoading ? "..." : dashboardStats?.mostUsedCategory}
            </div>
            <div className="text-[1rem] font-normal text-gray-600">
              Most Used Category
            </div>
          </div>

          <div className="flex h-full flex-col items-start gap-3 rounded-xl bg-white p-6 shadow-lg">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-orange-100">
              <Clock3 className="text-orange-600" size={24} />
            </div>
            <div className="max-w-full break-words text-[1.75rem] font-bold leading-tight text-gray-800">
              {statsLoading
                ? "..."
                : formatDate(dashboardStats?.lastActivityDate ?? null)}
            </div>
            <div className="text-[1rem] font-normal text-gray-600">
              Last Time Took Exercise
            </div>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="rounded-xl bg-white p-8 shadow-lg">
          <h2 className="mb-4 text-heading-2 font-bold text-gray-800">
            Quick Actions
          </h2>
          <div className="grid auto-rows-fr gap-4 md:grid-cols-3">
            <button
              onClick={() => navigate("/documents")}
              className="flex h-full min-h-12 flex-col items-start rounded-lg border-2 border-gray-200 p-6 text-left transition-all hover:border-blue-500 hover:bg-blue-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <FileText className="text-blue-600 mb-3" size={32} />
              <h3 className="dashboard-action__title mb-2 font-semibold text-gray-800">
                Upload Document
              </h3>
              <p className="dashboard-action__description text-[1rem] text-gray-600">
                Add new reading materials
              </p>
            </button>

            <button
              onClick={() => navigate("/settings")}
              className="flex h-full min-h-12 flex-col items-start rounded-lg border-2 border-gray-200 p-6 text-left transition-all hover:border-blue-500 hover:bg-blue-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Settings className="text-blue-600 mb-3" size={32} />
              <h3 className="dashboard-action__title mb-2 font-semibold text-gray-800">
                Adjust Settings
              </h3>
              <p className="dashboard-action__description text-[1rem] text-gray-600">
                Customize your reading experience
              </p>
            </button>

            <button
              onClick={() => navigate("/help")}
              className="flex h-full min-h-12 flex-col items-start rounded-lg border-2 border-gray-200 p-6 text-left transition-all hover:border-blue-500 hover:bg-blue-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <BookOpen className="text-blue-600 mb-3" size={32} />
              <h3 className="dashboard-action__title mb-2 font-semibold text-gray-800">
                View Tutorials
              </h3>
              <p className="dashboard-action__description text-[1rem] text-gray-600">
                Learn how to use the tools
              </p>
            </button>
          </div>
        </section>

        {/* Recent Documents */}
        <section className="rounded-xl bg-white p-8 shadow-lg">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">
            Recent Documents
          </h2>
          {documents.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-600 mb-4">No documents yet</p>
              <button
                onClick={() => navigate("/documents")}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Upload Your First Document
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {documents.slice(0, 5).map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                  onClick={() => navigate(`/reader/${doc.id}`)}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <FileText className="text-blue-600" size={24} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">
                        {doc.title}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {doc.category} •{" "}
                        {doc.createdAt
                          ? new Date(doc.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              },
                            )
                          : "Unknown Date"}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/reader/${doc.id}`);
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                    >
                      Read
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/exercise-selector/${doc.id}`);
                      }}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold"
                    >
                      Generate Exercise
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
