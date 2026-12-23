# Captions

There are two kinds: the words on the video, and the text you post with it.

## Words on the video

`burn.py` makes these from the timeline. The rules it follows:

- One word at a time, in capitals, white with a black outline, at 70 % of the height.
- Each word stays until the next one arrives, so the screen never blinks.
- Words shorter than 6 frames join their neighbour.
- Only the first word after a pause pops. The rest simply swap.

Spelling comes from `script.json`, so fix mistakes there and run `timeline.py` again.

## Text for the post

Write a separate version for each platform. Never paste the same text everywhere. Save them all in `out/<name>/social.md`.

### YouTube Shorts
- **Title:** under 60 characters, the absurd fact first. Give two spare titles to test.
- **Description:** two or three sentences with the who, where and when, then one question.
- **Hashtags:** `#shorts` plus three or four specific ones.

### TikTok
- One or two casual lines, mostly lowercase. Tease the twist without giving it away.
- Three to five hashtags, with `#historytok` when it fits.

### Instagram Reels
- **First line:** the hook with the words people search for. Only this shows before "more".
- **Body:** two or three short paragraphs with one detail that is not in the video.
- **Ending:** one request: send it to a friend, save it, or answer a question.
- Up to five hashtags.

### Pinned comment
A short question people can answer in five words.

## Template

```markdown
# <Title of the video>

## YouTube Shorts
**Title:**
**Spare titles:**
**Description:**

## TikTok

## Instagram Reels

## Pinned comment

## Good to know
Disputed facts, and a friendly reply if someone corrects you.
```

## Example

**YouTube title:** He Sold the Eiffel Tower. Then Tried Again. 🗼

**YouTube description:**
In 1925, con man Victor Lustig read that the Eiffel Tower was rusting and costing Paris a fortune. So he forged government papers, invited five scrap dealers to a fancy hotel, and sold them iron he didn't own.
Would you have fallen for it?
#shorts #history #eiffeltower #truestory

**TikTok:** he sold the eiffel tower and the buyer was too embarrassed to tell the police 💀 so he came back to try again #history #historytok #truestory #eiffeltower

**Instagram:**
This man sold the Eiffel Tower. Then he came back to sell it again. 🗼

Paris, 1925. Victor Lustig forged government papers and convinced a scrap dealer the city was secretly tearing the tower down.

What sealed it? He asked for a bribe. Only a real official would do that, right?

Send this to the friend who would 100% buy the Eiffel Tower 👇
#history #truestory #eiffeltower #paris #historyfacts

**Pinned comment:** Be honest: would the bribe have convinced you? 👀

## Before posting

- Every claim in the text is true and matches the video. Do not promise something the video doesn't show.
- No fake urgency, no "wait for the end", no wall of hashtags.
- Use one or two emojis at most.
- Pick a cover frame with a big face or the absurd moment, and check it still reads at thumbnail size.
- The person approves the text before anything is posted or scheduled.
