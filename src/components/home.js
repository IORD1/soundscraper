import './home.css';
import { useLayoutEffect, useRef, useState } from "react";
import { Theme } from '@astryxdesign/core/theme';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text, useTruncation } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Tooltip } from '@astryxdesign/core/Tooltip';
import { soundscraperTheme } from '../theme';
import Spinner from "./spinner";

import { ReactComponent as Downloadit } from './assests/downloadit.svg';
import { ReactComponent as Downloaded } from './assests/downloadDone.svg';
import { ReactComponent as Expand } from './assests/expand.svg';
import { ReactComponent as Hiden } from './assests/hide.svg';

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:3001";

function millisToMinutesAndSeconds(millis) {
    // round once, on whole seconds, so 3:59.6 reads 4:00 and never 3:60
    var total = Math.round(millis / 1000);
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
    return minutes + ":" + (seconds < 10 ? '0' : '') + seconds;
}

// How far the card can be magnified and still fit the window with a margin around it.
// home.css applies it only where the card stands alone on a dark screen (phones and tablets),
// so a tablet shows a big card instead of a small one in a lot of empty space.
const CARD_WIDTH = 450;   // as in home.css
const CARD_HEIGHT = 616;  // its tallest state (the list-only view, 611px) plus a little slack
const CARD_MARGIN = 20;
const CARD_FIT_MAX = 2;

function cardFit() {
    const { clientWidth, clientHeight } = document.documentElement;
    const fit = Math.min(
        (clientWidth - 2 * CARD_MARGIN) / CARD_WIDTH,
        (clientHeight - 2 * CARD_MARGIN) / CARD_HEIGHT
    );
    // never shrinks: a screen smaller than the card (a phone) keeps the normal size
    return Math.max(1, Math.min(fit, CARD_FIT_MAX));
}

// One line of text. When it does not fit it ends in "…" and shows all of itself on hover.
// (Text can do this alone, but under React's StrictMode its own tooltip misses the first hover.)
function CutText({ children, ...textProps }) {
    const { ref, isTruncated, fullText } = useTruncation({ maxLines: 1 });
    return (
        <Tooltip content={fullText} isEnabled={isTruncated}>
            <Text ref={ref} maxLines={1} hasTruncateTooltip={false} {...textProps}>{children}</Text>
        </Tooltip>
    );
}

function Home() {
    const [isLoading, setIsLoading] = useState(false);
    const [link, setLink] = useState("");
    const [data, setdata] = useState();
    const [isworking, setisworking] = useState(false);
    const [downloadingSongs, setDownloadingSongs] = useState([]);
    const [downloadedSongs, setDownloadedSongs] = useState([]);
    const [hide, setHide] = useState(false);
    const playbox = useRef(null);
    const [fit, setFit] = useState(1);

    // keeps the magnification right as the window is resized or the tablet is turned
    useLayoutEffect(() => {
        const update = () => setFit(cardFit());
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, []);

    // The backend reads the playlist, from Spotify or from YouTube Music, and
    // answers in one shape:
    //   { name, image, truncated, tracks: [{ id, name, artist, durationMs, image, videoUrl }] }
    async function callit(){
        if(isLoading){
            return;
        }
        const wanted = link.trim();
        if(wanted === ""){
            alert("Please Enter a Link")
            return;
        }

        setIsLoading(true);
        try {
            const result = await fetch(API_BASE + "/playlist?url=" + encodeURIComponent(wanted));
            const playlist = await result.json().catch(() => ({}));
            if(!result.ok || !Array.isArray(playlist.tracks)){
                throw new Error(playlist.error || "Could not load that playlist (the backend answered " + result.status + ")");
            }
            setdata(playlist);
            // a new list starts at its first song, wherever the old one was scrolled to
            if(playbox.current){
                playbox.current.scrollTop = 0;
            }
        } catch (err) {
            // fetch itself throws a TypeError when the backend cannot be reached
            alert(err instanceof TypeError ? "Could not reach the backend at " + API_BASE : err.message);
        }
        setIsLoading(false);
    }

    async function downloadQueue(track){
        if (downloadingSongs.includes(track.id)) {
            alert("Music is already being downloaded");
            return;
        }
        setDownloadingSongs((prevSongs) => [...prevSongs, track.id]);

        let saved = false;
        try {
            let video;
            if (track.videoUrl) {
                // A YouTube track already has its link. Keep the artist in the file name when the title lacks it.
                const hasArtist = track.name.toLowerCase().includes(track.artist.toLowerCase());
                video = { url: track.videoUrl, name: hasArtist ? track.name : track.artist + " - " + track.name };
            } else {
                video = await getVedioLink(track);
            }
            saved = await loadingMusic(video.url, video.name);
        } catch (err) {
            console.error(err);
        }

        setDownloadingSongs((prevSongs) => prevSongs.filter((songId) => songId !== track.id));
        if (saved) {
            setDownloadedSongs((prevSongs) => [...prevSongs, track.id]);
        } else {
            alert("Could not download " + track.name);
        }
    }

    // Finds a Spotify track on YouTube. The backend runs the search, so the API key stays out of the browser.
    async function getVedioLink(track){
        const query = track.name + " by " + track.artist;
        const result = await fetch(API_BASE + "/search?q=" + encodeURIComponent(query));
        const video = await result.json().catch(() => ({}));
        if (!result.ok || !video.url) {
            throw new Error(video.error || "Nothing on YouTube for " + query);
        }
        return video;
    }

    // Asks the backend to save the song. True only when the backend says it was saved.
    const loadingMusic = async (fetchurl, nameOfSong) => {
        const response = await fetch(API_BASE + "/downloadit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url : fetchurl,
            name: nameOfSong
          }),
        });
        return response.ok;
      };

    function coptyit(){
        navigator.clipboard.writeText("https://open.spotify.com/playlist/6IRs4uMfjBzzI4ADvFagX8?si=5cab429ec262496a");
    }

    const toggleLabel = hide ? "Show the link box" : "Show more of the list";

  return (
    <Theme theme={soundscraperTheme} mode="dark">
    <div className="Home" style={{ "--card-fit": fit }}>
        {isLoading ? <Spinner /> : null}
        <section>
            {/* <button onClick={()=>{coptyit()}}>copy</button> */}
                <div id="logo">
                    <img src="https://www.freepnglogos.com/uploads/spotify-logo-png/spotify-icon-marilyn-scott-0.png" alt="Spotify-Logo" width="50" />
                    <Heading level={1} textWrap="nowrap">Select a Playlist</Heading>
                    <IconButton
                        label={toggleLabel}
                        tooltip={toggleLabel}
                        icon={<Icon icon={hide ? Expand : Hiden} color="secondary" size="lg" className="glyph" />}
                        size="md"
                        className="round-button"
                        onClick={() => setHide(!hide)}
                    />
                </div>
                {hide ? null :
                    <>
                    <nav>
                        <label htmlFor="link">Paste a public Spotify or YouTube Music playlist link</label>
                    </nav>

                    {/* onSubmit, so that Enter in the box loads the playlist instead of reloading the page */}
                    <form id="linkform" onSubmit={(event) => { event.preventDefault(); callit(); }}>
                        {/* the white box is the one light area on the dark card */}
                        <Theme theme={soundscraperTheme} mode="light">
                            <TextInput
                                id="link"
                                label="Playlist link"
                                isLabelHidden
                                placeholder="Playlist link"
                                value={link}
                                onChange={setLink}
                                isDisabled={isLoading}
                                size="lg"
                                width="100%"
                                autoComplete="off"
                                autoCapitalize="off"
                                hasAutoCorrect={false}
                                hasSpellCheck={false}
                                inputMode="url"
                                enterKeyHint="go"
                            />
                        </Theme>
                        <Button
                            label="Get Playlist"
                            type="submit"
                            variant="primary"
                            size="lg"
                            width="100%"
                            isDisabled={isLoading}
                        />
                    </form>
                    </>
                }
                {data ?
                <div id="namebox">
                    <div id="nameboxborder">
                        <div id="nameboximage" style={data.image ? {backgroundImage:"url(" + data.image + ")"} : undefined}></div>
                        <CutText id="nameboxname">{data.name}</CutText>
                        <Text id="nameboxcount" type="supporting" textWrap="nowrap">
                            {data.truncated ? "first 100 tracks" : data.tracks.length + (data.tracks.length === 1 ? " track" : " tracks")}
                        </Text>
                    </div>
                </div>
                 : null}

                <div id="playboxwrapper">
                    <div id="filterit"></div>
                    <div id="playbox" ref={playbox} style={{ height: hide ? 400 : 200 }}>
                        {data ?
                            <List density="compact">
                                {data.tracks.map(track => {
                                    // Spotify gives no picture per track, so those rows show the playlist cover
                                    const picture = track.image || data.image;
                                    const isDownloading = downloadingSongs.includes(track.id);
                                    const isDownloaded = downloadedSongs.includes(track.id);
                                    return <ListItem
                                        key={track.id}
                                        className="track"
                                        startContent={<div className="track-art" style={picture ? {backgroundImage:"url(" + picture + ")"} : undefined}></div>}
                                        label={<CutText>{track.name}</CutText>}
                                        description={<CutText type="supporting">{track.artist}</CutText>}
                                        endContent={
                                            <HStack gap={2} vAlign="center">
                                            <Text type="supporting" size="xsm" hasTabularNumbers>{millisToMinutesAndSeconds(track.durationMs)}</Text>
                                            <IconButton
                                                label={"Download " + track.name}
                                                tooltip={isDownloading ? "Downloading…" : isDownloaded ? "Downloaded" : "Download"}
                                                icon={<Icon icon={isDownloaded ? Downloaded : Downloadit} size="lg" className="glyph" />}
                                                size="md"
                                                className={"round-button " + (isDownloading ? "download-busy" : isDownloaded ? "download-done" : "download-ready")}
                                                isLoading={isDownloading}
                                                onClick={() => downloadQueue(track)}
                                            />
                                            </HStack>
                                        }
                                    />;
                                })}
                            </List>
                        :
                            <div id="nullmusic">
                                <Text color="secondary">Enter playlist link to see music</Text>
                            </div>
                        }
                    </div>
                </div>
            </section>
    </div>
    </Theme>
  );
}

export default Home;
