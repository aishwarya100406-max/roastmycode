export default function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 text-zinc-400">
      <span className="text-sm">The senior dev is reading your code</span>
      <span className="flex gap-1">
        <span className="h-2 w-2 animate-bounce rounded-full bg-orange-400 [animation-delay:-0.3s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-orange-400 [animation-delay:-0.15s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-orange-400" />
      </span>
    </div>
  );
}
