namespace TrikeGo.Integration.Tests;

/// <summary>A clock that stands still until a test moves it. Its timers never tick, so nothing happens by itself.</summary>
public sealed class FakeClock : TimeProvider
{
    private readonly TaskCompletionSource<TimeSpan> _firstPeriod = new();
    private DateTimeOffset _now = new(2027, 1, 1, 12, 0, 0, TimeSpan.Zero);

    /// <summary>How often the first timer of the app should tick. Known as soon as the app has asked for it.</summary>
    public Task<TimeSpan> FirstPeriod => _firstPeriod.Task;

    public override DateTimeOffset GetUtcNow() => _now;

    public void Advance(TimeSpan time) => _now += time;

    public override ITimer CreateTimer(TimerCallback callback, object? state, TimeSpan dueTime, TimeSpan period)
    {
        _firstPeriod.TrySetResult(period);
        return new SilentTimer();
    }

    private sealed class SilentTimer : ITimer
    {
        public bool Change(TimeSpan dueTime, TimeSpan period) => true;

        public void Dispose()
        {
        }

        public ValueTask DisposeAsync() => ValueTask.CompletedTask;
    }
}
