// Node 25+ removed buffer.SlowBuffer, but jsonwebtoken -> jwa -> buffer-equal-constant-time
// still reads it. Point it at Buffer so JWT works on every Node version (no-op on Node <= 24).
import buffer from 'buffer';
if (!buffer.SlowBuffer) buffer.SlowBuffer = buffer.Buffer;
