import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { Link } from "react-router";
import api from "../utils/api.js";
import Spinner from "../components/Shared/Spinner.jsx";
import { TaskDistributionChart } from "../components/Shared/TaskDistributionChart.jsx";
import usePageTitle from "../utils/usePageTitle.js";
import { useToast } from "../components/Shared/Toast.jsx";


// Return a greeting based on the user's local hour.
const getGreeting = (hour) => {
  if (hour >= 5 && hour < 12) {
    return "Good morning";
  }

  if (hour >= 12 && hour < 17) {
    return "Good afternoon";
  }

  return "Good evening";
};

const Dashboard = () => {
  const { user } = useAuth();
  const greeting = getGreeting(new Date().getHours());
  const [tasks, setTasks] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const { addToast } = useToast();

  usePageTitle("Dashboard");

  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        const { data } = await api.get("/tasks?limit=50", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const tasks = data.tasks;
        setTasks(tasks);
        setRecentTasks(tasks.slice(0, 5));
      } catch (err) {
        if (controller.signal.aborted) return;
        addToast(err.response?.data?.message || "Couldn't load dashboard.", "error");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => controller.abort();
  }, [addToast]);

  if (loading) return <div className="flex-1 flex items-center justify-center"><Spinner size="lg" /></div>;

  const statusColor = { todo: "text-text-secondary bg-surface-raised", "in-progress": "text-yellow-400 bg-yellow-400/10", done: "text-emerald-400 bg-emerald-400/10" };
  const priorityDot = { low: "bg-emerald-500", medium: "bg-yellow-500", high: "bg-red-500" };

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      {/* ── Greeting ─────────────────────── */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          {greeting}, <span className="text-primary-400">{user?.name?.split(" ")[0]}</span> 👋
        </h1>
        <p className="text-text-muted text-sm mt-1">Here's what's going on with your tasks.</p>
      </div>

      {/* ── Task Distribution ────────────── */}
      <div className="w-full min-w-0 mb-8">
        <TaskDistributionChart tasks={tasks} />
      </div>

      {/* ── Recent Tasks ─────────────────── */}
      <div className="bg-surface-card border border-border-subtle rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">Recent Tasks</h2>
          <Link to="/tasks" className="text-primary-400 hover:text-primary-300 text-sm font-medium transition-colors">View all →</Link>
        </div>
        {recentTasks.length === 0 ? (
          <p className="text-text-muted text-sm text-center py-8">No tasks yet. <Link to="/tasks" className="text-primary-400 hover:underline">Create one →</Link></p>
        ) : (
          <div className="flex flex-col gap-2">
            {recentTasks.map((task) => (
              <div key={task._id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-raised/50 transition-colors">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${priorityDot[task.priority]}`} />
                <p className="text-sm text-slate-200 flex-1 truncate">{task.title}</p>
                <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${statusColor[task.status]}`}>
                  {task.status === "in-progress" ? "In Progress" : task.status.charAt(0).toUpperCase() + task.status.slice(1)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
