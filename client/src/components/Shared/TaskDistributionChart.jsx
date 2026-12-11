import { Card, ChartContainer } from "@coditas-ai/sunset-ui";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { getTaskDistribution } from "../../utils/taskDistribution.js";

const SEGMENT_FILLS = {
  "To Do": "var(--sunset-status-info)",
  "In Progress": "var(--sunset-status-warning)",
  Done: "var(--sunset-status-success)",
};

function formatSegment(name, value, percentage) {
  return `${name}: ${value} (${percentage}%)`;
}

function TaskDistributionTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const entry = payload[0];
  const segment = entry.payload || {};
  const name = entry.name || segment.status || segment.name || "";
  const value = entry.value ?? segment.count ?? 0;
  const percentage = segment.percentage ?? entry.percentage ?? 0;
  return <div>{formatSegment(name, value, percentage)}</div>;
}

function formatTooltip(value, name, item) {
  const segment = item?.payload || item || {};
  const label = name || segment.status || segment.name || "";
  const percentage = segment.percentage ?? 0;
  return formatSegment(label, value, percentage);
}

export function TaskDistributionChart({ tasks }) {
  const { total, segments } = getTaskDistribution(tasks);

  const chart = (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={segments}
          dataKey="count"
          nameKey="status"
          cx="50%"
          cy="50%"
          outerRadius={80}
          isAnimationActive={false}
        >
          {segments.map((segment) => (
            <Cell
              key={segment.status}
              fill={SEGMENT_FILLS[segment.status] || segment.color}
            />
          ))}
        </Pie>
        <Tooltip formatter={formatTooltip} content={TaskDistributionTooltip} />
      </PieChart>
    </ResponsiveContainer>
  );

  return (
    <div className="task-distribution-chart">
      <Card>
        <h2>Tasks by status</h2>
        {total === 0 ? (
          <p>No tasks yet</p>
        ) : (
          <>
            {typeof ChartContainer !== "undefined" ? (
              <ChartContainer height={240} minHeight={240}>
                {chart}
              </ChartContainer>
            ) : (
              chart
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {segments.map((segment) => (
                <span key={segment.status}>
                  {formatSegment(segment.status, segment.count, segment.percentage)}
                </span>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
