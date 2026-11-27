import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import { TrendingUp, TrendingDown, Minus, CheckCircle2, Target } from 'lucide-react';
import { useCareerStore, type CareerGoal } from '../../../store/career';

interface ProgressChartProps {
  goalId: string;
  goal?: CareerGoal;
}

interface ProgressDataPoint {
  date: string;
  progress: number;
  milestones: number;
}

export default function ProgressChart({ goalId, goal: propGoal }: ProgressChartProps) {
  const { currentGoal, goals } = useCareerStore();
  const goal = propGoal || (currentGoal?.id === goalId ? currentGoal : goals.find((g) => g.id === goalId));

  const { chartData, currentProgress, progressChange, trend, completedCount, totalCount, proficientSkills, totalSkills, daysRemaining } =
    useMemo(() => {
      const milestones = goal?.milestones || [];
      const skillGaps = goal?.skillGaps || [];
      const total = milestones.length;
      const completed = milestones.filter((m) => m.status === 'COMPLETED').length;
      const proficient = skillGaps.filter((s) => s.status === 'PROFICIENT').length;

      // Real-time current progress derived from milestones (or fallback to goal.progress)
      const liveProgress =
        total > 0
          ? Math.round(
              (milestones.reduce(
                (sum, m) => sum + (m.status === 'COMPLETED' ? 100 : Math.max(0, Math.min(100, m.progress || 0))),
                0
              ) /
                total) *
                10
            ) / 10
          : Math.round((goal?.progress || 0) * 10) / 10;

      const now = new Date();
      const rawStart = goal?.startDate || goal?.createdAt ? new Date(goal.startDate || goal.createdAt) : new Date(now);
      // Use up to 10 evenly spaced intervals from goal start (or 7 days ago if created today) to today
      const minStart = new Date(now);
      minStart.setDate(minStart.getDate() - 7);
      const effectiveStart = rawStart < minStart ? rawStart : minStart;

      // Cap lookback to 12 weeks so long-running goals stay readable
      const maxLookback = new Date(now);
      maxLookback.setDate(maxLookback.getDate() - 84);
      const timelineStart = effectiveStart > maxLookback ? effectiveStart : maxLookback;

      const totalMs = Math.max(1, now.getTime() - timelineStart.getTime());
      const numPoints = 8;
      const points: ProgressDataPoint[] = [];

      for (let i = 0; i < numPoints; i++) {
        const ratio = i / (numPoints - 1);
        const pointDate = new Date(timelineStart.getTime() + totalMs * ratio);
        // End of day for the final "Today" point so any just-completed milestone is included
        const cutoff = i === numPoints - 1 ? new Date(now.getTime() + 60000) : pointDate;

        let completedAtPoint = 0;
        let progressSumAtPoint = 0;

        for (const m of milestones) {
          if (m.status === 'COMPLETED') {
            const compDate = new Date(m.completedAt || m.updatedAt || m.createdAt);
            if (compDate <= cutoff) {
              completedAtPoint += 1;
              progressSumAtPoint += 100;
            }
          } else if ((m.progress || 0) > 0) {
            const updDate = new Date(m.updatedAt || m.createdAt);
            if (updDate <= cutoff) {
              progressSumAtPoint += Math.max(0, Math.min(100, m.progress || 0));
            }
          }
        }

        const pointProgress =
          total > 0
            ? Math.round((progressSumAtPoint / total) * 10) / 10
            : i === numPoints - 1
              ? liveProgress
              : 0;

        points.push({
          date:
            i === numPoints - 1
              ? 'Today'
              : pointDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          progress: pointProgress,
          milestones: completedAtPoint,
        });
      }

      // Compute change vs 1 week ago (or previous bucket)
      const oneWeekAgo = new Date(now);
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      let progressOneWeekAgo = 0;
      if (total > 0) {
        let sumWeekAgo = 0;
        for (const m of milestones) {
          if (m.status === 'COMPLETED') {
            const compDate = new Date(m.completedAt || m.updatedAt || m.createdAt);
            if (compDate <= oneWeekAgo) {
              sumWeekAgo += 100;
            }
          } else if ((m.progress || 0) > 0) {
            const updDate = new Date(m.updatedAt || m.createdAt);
            if (updDate <= oneWeekAgo) {
              sumWeekAgo += Math.max(0, Math.min(100, m.progress || 0));
            }
          }
        }
        progressOneWeekAgo = Math.round((sumWeekAgo / total) * 10) / 10;
      } else {
        progressOneWeekAgo = points.length > 1 ? points[points.length - 2].progress : 0;
      }

      const delta = Math.round((liveProgress - progressOneWeekAgo) * 10) / 10;

      let computedTrend: 'up' | 'down' | 'stable' = 'stable';
      if (delta > 0.5) computedTrend = 'up';
      else if (delta < -0.5) computedTrend = 'down';

      const remainingDays = goal?.targetDate
        ? Math.ceil((new Date(goal.targetDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        : null;

      return {
        chartData: points,
        currentProgress: liveProgress,
        progressChange: delta,
        trend: computedTrend,
        completedCount: completed,
        totalCount: total,
        proficientSkills: proficient,
        totalSkills: skillGaps.length,
        daysRemaining: remainingDays,
      };
    }, [goal]);

  const remainingMilestones = Math.max(0, totalCount - completedCount);

  return (
    <div className="space-y-4">
      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Current Progress</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {currentProgress.toFixed(1)}%
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {completedCount} of {totalCount} milestones completed
              </div>
            </div>
            <div
              className={`p-3 rounded-lg ${
                trend === 'up'
                  ? 'bg-emerald-100 dark:bg-emerald-900/30'
                  : trend === 'down'
                    ? 'bg-red-100 dark:bg-red-900/30'
                    : 'bg-gray-100 dark:bg-gray-700'
              }`}
            >
              {trend === 'up' ? (
                <TrendingUp className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              ) : trend === 'down' ? (
                <TrendingDown className="w-6 h-6 text-red-600 dark:text-red-400" />
              ) : (
                <Minus className="w-6 h-6 text-gray-600 dark:text-gray-400" />
              )}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-600 dark:text-gray-400">Weekly Change</div>
          <div
            className={`text-2xl font-bold mt-1 ${
              progressChange > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : progressChange < 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-gray-900 dark:text-white'
            }`}
          >
            {progressChange > 0 ? '+' : ''}
            {progressChange.toFixed(1)}%
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Compared to 7 days ago
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-600 dark:text-gray-400">Trend</div>
          <div className="text-lg font-semibold mt-1">
            {trend === 'up' && (
              <span className="text-emerald-600 dark:text-emerald-400">📈 Improving</span>
            )}
            {trend === 'down' && (
              <span className="text-red-600 dark:text-red-400">📉 Declining</span>
            )}
            {trend === 'stable' && (
              <span className="text-gray-600 dark:text-gray-400">
                {currentProgress === 100 ? '🏆 Completed' : '➡️ Steady'}
              </span>
            )}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {totalSkills > 0 ? `${proficientSkills}/${totalSkills} skills proficient` : 'Live goal tracking'}
          </div>
        </div>
      </div>

      {/* Area Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Progress Timeline
        </h4>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="progressGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
            <XAxis dataKey="date" stroke="#6b7280" style={{ fontSize: '12px' }} />
            <YAxis
              domain={[0, 100]}
              stroke="#6b7280"
              style={{ fontSize: '12px' }}
              label={{ value: 'Progress %', angle: -90, position: 'insideLeft', style: { fill: '#6b7280' } }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1f2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#fff',
              }}
              formatter={(value: number) => [`${value.toFixed(1)}%`, 'Progress']}
            />
            <Area
              type="monotone"
              dataKey="progress"
              stroke="#10b981"
              strokeWidth={2}
              fill="url(#progressGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Milestones Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Milestones Completed
        </h4>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
            <XAxis dataKey="date" stroke="#6b7280" style={{ fontSize: '12px' }} />
            <YAxis
              allowDecimals={false}
              domain={[0, Math.max(totalCount, 1)]}
              stroke="#6b7280"
              style={{ fontSize: '12px' }}
              label={{ value: 'Milestones', angle: -90, position: 'insideLeft', style: { fill: '#6b7280' } }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1f2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#fff',
              }}
              formatter={(value: number) => [`${value} / ${totalCount}`, 'Milestones']}
            />
            <Line
              type="stepAfter"
              dataKey="milestones"
              stroke="#3b82f6"
              strokeWidth={3}
              dot={{ fill: '#3b82f6', r: 5 }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Real-Time Insights */}
      <div className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
          📊 Live Trajectory Insights
        </h4>
        <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
          {currentProgress >= 100 && totalCount > 0 ? (
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
              <span>
                Congratulations! All {totalCount} milestones for <strong>{goal?.targetRole}</strong> are completed.
              </span>
            </li>
          ) : trend === 'up' ? (
            <li className="flex items-start gap-2">
              <span className="text-emerald-500 font-bold">✓</span>
              <span>
                Your progress grew by <strong>+{progressChange.toFixed(1)}%</strong> this week ({completedCount}/{totalCount} milestones done). Keep up the momentum!
              </span>
            </li>
          ) : (
            <li className="flex items-start gap-2">
              <span className="text-blue-500 font-bold">→</span>
              <span>
                {totalCount === 0
                  ? 'Add milestones in the Milestones tab to start tracking your weekly execution velocity.'
                  : `${completedCount} of ${totalCount} milestones completed so far. Complete your next milestone to boost weekly momentum.`}
              </span>
            </li>
          )}

          {remainingMilestones > 0 && daysRemaining !== null && (
            <li className="flex items-start gap-2">
              <Target className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
              <span>
                {daysRemaining > 0
                  ? `You have ${remainingMilestones} milestone${remainingMilestones > 1 ? 's' : ''} remaining over ${daysRemaining} days (~1 milestone every ${Math.max(1, Math.round(daysRemaining / remainingMilestones))} days to stay on target).`
                  : `Target date passed ${Math.abs(daysRemaining)} days ago with ${remainingMilestones} milestone${remainingMilestones > 1 ? 's' : ''} remaining — consider updating your target date or prioritizing high-impact milestones.`}
              </span>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
