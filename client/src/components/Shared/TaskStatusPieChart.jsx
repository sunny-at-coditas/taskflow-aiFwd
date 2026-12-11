import { getTaskStatusDistribution } from "../../utils/taskStatusDistribution";

const CENTER = 100;
const RADIUS = 80;
const FULL_CIRCLE_DEGREES = 360;
const HALF_CIRCLE_DEGREES = 180;

const SEGMENT_COLORS = ["#3b82f6", "#f59e0b", "#22c55e"];

const CANONICAL_SEGMENTS = [
  { status: "todo", label: "To Do", color: "#3b82f6" },
  { status: "in-progress", label: "In Progress", color: "#f59e0b" },
  { status: "done", label: "Done", color: "#22c55e" },
];

const STATUS_META = {
  todo: CANONICAL_SEGMENTS[0],
  "to do": CANONICAL_SEGMENTS[0],
  "in-progress": CANONICAL_SEGMENTS[1],
  "in progress": CANONICAL_SEGMENTS[1],
  inprogress: CANONICAL_SEGMENTS[1],
  done: CANONICAL_SEGMENTS[2],
};

function getCount(segment) {
  return Number(segment?.count ?? segment?.value ?? 0) || 0;
}

function normalizeSegment(segment, index, total) {
  const rawLabel = segment?.label ?? segment?.name ?? segment?.status ?? "";
  const rawStatus = segment?.status ?? segment?.label ?? segment?.name ?? "";
  const meta =
    STATUS_META[String(rawStatus).toLowerCase().trim()] ||
    STATUS_META[String(rawLabel).toLowerCase().trim()];

  const label = meta ? meta.label : rawLabel || `Segment ${index + 1}`;
  const color = meta
    ? meta.color
    : SEGMENT_COLORS[index % SEGMENT_COLORS.length];
  const count = getCount(segment);
  const rawPercentage = segment?.percentage ?? segment?.percent;
  const parsedPercentage = Number(rawPercentage);
  const percentage =
    rawPercentage !== undefined &&
    rawPercentage !== null &&
    Number.isFinite(parsedPercentage)
      ? parsedPercentage
      : total > 0
        ? (count / total) * 100
        : 0;

  return {
    label,
    count,
    percentage,
    color,
    status:
      segment?.status ?? meta?.status ?? String(rawStatus).toLowerCase().trim(),
  };
}

function normalizeDistribution(distribution) {
  const rawSegments = Array.isArray(distribution)
    ? distribution
    : distribution?.segments ||
      distribution?.distribution ||
      distribution?.slices ||
      distribution?.data ||
      [];

  let segmentList = Array.isArray(rawSegments) ? rawSegments : [];

  if (
    segmentList.length === 0 &&
    distribution &&
    typeof distribution === "object" &&
    !Array.isArray(distribution)
  ) {
    segmentList = CANONICAL_SEGMENTS.filter((canonical) =>
      [canonical.status, canonical.label, canonical.label.toLowerCase()].some(
        (key) => typeof distribution[key] === "number",
      ),
    ).map((canonical) => ({
      status: canonical.status,
      label: canonical.label,
      count:
        distribution[canonical.status] ??
        distribution[canonical.label] ??
        distribution[canonical.label.toLowerCase()] ??
        0,
    }));
  }

  const totalFromResult =
    !Array.isArray(distribution) && typeof distribution?.total === "number"
      ? distribution.total
      : undefined;
  const summedTotal = segmentList.reduce(
    (sum, segment) => sum + getCount(segment),
    0,
  );
  const total = totalFromResult ?? summedTotal;

  let segments = segmentList.map((segment, index) =>
    normalizeSegment(segment, index, total),
  );

  const hasCanonicalSegment = segments.some((segment) =>
    CANONICAL_SEGMENTS.some((canonical) => canonical.label === segment.label),
  );

  if (hasCanonicalSegment) {
    CANONICAL_SEGMENTS.forEach((canonical, canonicalIndex) => {
      if (!segments.some((segment) => segment.label === canonical.label)) {
        segments.splice(Math.min(canonicalIndex, segments.length), 0, {
          label: canonical.label,
          status: canonical.status,
          color: canonical.color,
          count: 0,
          percentage: 0,
        });
      }
    });
  }

  const effectiveTotal =
    total === 0
      ? segments.reduce((sum, segment) => sum + segment.count, 0)
      : total;

  segments.sort((a, b) => {
    const aIndex = CANONICAL_SEGMENTS.findIndex(
      (canonical) => canonical.label === a.label,
    );
    const bIndex = CANONICAL_SEGMENTS.findIndex(
      (canonical) => canonical.label === b.label,
    );
    const aOrder = aIndex === -1 ? CANONICAL_SEGMENTS.length : aIndex;
    const bOrder = bIndex === -1 ? CANONICAL_SEGMENTS.length : bIndex;
    return aOrder - bOrder;
  });

  const summedCount = segments.reduce(
    (sum, segment) => sum + segment.count,
    0,
  );
  if (effectiveTotal > 0 && summedCount > 0) {
    segments = segments.map((segment) => ({
      ...segment,
      percentage: (segment.count / effectiveTotal) * 100,
    }));
  }

  return { total: effectiveTotal, segments };
}

function polarToCartesian(radius, angleInDegrees) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: CENTER + radius * Math.cos(angleInRadians),
    y: CENTER + radius * Math.sin(angleInRadians),
  };
}

function describeSlice(startAngle, endAngle) {
  const start = polarToCartesian(RADIUS, startAngle);
  const end = polarToCartesian(RADIUS, endAngle);
  const largeArcFlag = endAngle - startAngle <= HALF_CIRCLE_DEGREES ? "0" : "1";

  return [
    `M ${CENTER} ${CENTER}`,
    `L ${start.x} ${start.y}`,
    `A ${RADIUS} ${RADIUS} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}

export function TaskStatusPieChart({ tasks }) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const distribution = getTaskStatusDistribution(safeTasks);
  const { total, segments } = normalizeDistribution(distribution);

  if (total === 0) {
    return (
      <div>
        <p>No tasks yet</p>
        <p>
          Create a task to see how your tasks are distributed by status.
        </p>
      </div>
    );
  }

  const visibleSegments = segments.filter((segment) => segment.count > 0);
  const slices = visibleSegments.map((segment, index) => {
    const startAngle = visibleSegments
      .slice(0, index)
      .reduce(
        (sum, previousSegment) =>
          sum + (previousSegment.count / total) * FULL_CIRCLE_DEGREES,
        0,
      );
    const endAngle =
      startAngle + (segment.count / total) * FULL_CIRCLE_DEGREES;
    return { ...segment, path: describeSlice(startAngle, endAngle) };
  });

  return (
    <div>
      <svg
        viewBox="0 0 200 200"
        width="100%"
        style={{ height: "auto", display: "block" }}
        role="img"
        aria-label="Task status distribution"
      >
        {visibleSegments.length === 1 ? (
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill={visibleSegments[0].color}
          />
        ) : (
          slices.map((segment) => (
            <path key={segment.label} d={segment.path} fill={segment.color} />
          ))
        )}
      </svg>
      <ul>
        {segments.map((segment) => (
          <li key={segment.label}>
            <span
              aria-hidden="true"
              style={{
                backgroundColor: segment.color,
                display: "inline-block",
                width: "12px",
                height: "12px",
                marginRight: "8px",
              }}
            />
            <span>{`${segment.label}: ${segment.count} (${segment.percentage.toFixed(1)}%)`}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default TaskStatusPieChart;
