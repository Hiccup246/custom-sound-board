import { page } from "fresh";
import { SoundBoardFooter } from "@/components/SoundBoardFooter.tsx";
import { HeadElement } from "@/components/HeadElement.tsx";
import SoundBoard from "@/islands/SoundBoard.tsx";
import { define } from "@/utils.ts";

export const handler = define.handlers({
  async GET(ctx) {
    const url = new URL(ctx.req.url);

    if (url.hostname == "custom-sound-board.com") {
      return Response.redirect("https://www.custom-sound-board.com", 308);
    }

    const soundClips = await soundClipPaths("./static/sound-clips");
    const soundClipDirs = await soundClipDirectories("./static/sound-clips");
    return page({ soundClips, soundClipDirs });
  },
});

export async function soundClipPaths(
  currentPath: string,
): Promise<SoundClip[]> {
  const soundClips: SoundClip[] = [];

  // readDir order is filesystem dependent, so sort for a stable result.
  const dirEntries = (await Array.fromAsync(Deno.readDir(currentPath))).sort(
    (a, b) => a.name.localeCompare(b.name),
  );

  for (const dirEntry of dirEntries) {
    const dirEntryName = dirEntry.name;
    const entryPath = `${currentPath}/${dirEntry.name}`;

    if (dirEntry.isFile && dirEntryName.endsWith(".mp3")) {
      const clipNameWithoutExtension = dirEntryName.slice(0, -4);
      const endOfFirstDirectory = entryPath.indexOf("/", 2);
      const clipPathWithoutStaticDir = "." +
        entryPath.slice(endOfFirstDirectory);

      soundClips.push({
        src: clipPathWithoutStaticDir,
        name: clipNameWithoutExtension,
      });
    }

    if (dirEntry.isDirectory) {
      soundClips.push(...await soundClipPaths(entryPath));
    }
  }

  return soundClips;
}

export async function soundClipDirectories(
  currentPath: string,
): Promise<string[]> {
  const soundClipDirs: string[] = [];

  for await (const dirEntry of Deno.readDir(currentPath)) {
    const dirEntryName = dirEntry.name;
    const entryPath = `${currentPath}/${dirEntry.name}`;

    if (dirEntry.isDirectory) {
      soundClipDirs.push(dirEntryName);
      soundClipDirs.push(...await soundClipDirectories(entryPath));
    }
  }

  return soundClipDirs;
}

export default define.page<typeof handler>(function Home({ data }) {
  return (
    <div class="flex flex-col">
      <HeadElement />
      <SoundBoard
        soundClips={data.soundClips}
        soundClipDirs={data.soundClipDirs}
      />
      <SoundBoardFooter />
    </div>
  );
});
