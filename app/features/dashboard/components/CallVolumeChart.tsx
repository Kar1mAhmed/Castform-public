/** Placeholder bars until per-day call volume is exposed by the API. */
const SUCCESSFUL = [65, 45, 78, 52, 83, 67, 92, 58, 74, 89, 76, 64];
const FAILED = [12, 8, 15, 6, 10, 18, 9, 14, 7, 11, 16, 5];

export function CallVolumeChart() {
  return (
    <section
      aria-labelledby="call-volume-heading"
      className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2 dark:border-gray-700 dark:bg-gray-800"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="call-volume-heading"
          className="text-lg font-medium text-gray-900 dark:text-gray-100"
        >
          Call Volume
        </h2>
        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-primary" aria-hidden="true" />
            Successful
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-red-500" aria-hidden="true" />
            Failed
          </span>
        </div>
      </div>

      <div
        className="flex h-64 items-end justify-center gap-2 rounded-lg bg-gray-50 p-4 dark:bg-gray-700/50"
        role="img"
        aria-label="Illustrative call volume chart"
      >
        {SUCCESSFUL.map((height, index) => (
          <div key={index} className="flex flex-1 flex-col items-center gap-1">
            <div className="w-full rounded-t bg-primary/80" style={{ height: `${height}%` }} />
            <div
              className="w-full rounded-b bg-red-500/60"
              style={{ height: `${FAILED[index]}%` }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
