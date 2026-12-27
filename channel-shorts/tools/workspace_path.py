"""Paths in specs are written from the workspace folder (the one holding channel-shorts/), such as
channel-shorts/videos/<slug>/cut.mp4, so they hold no user name and work on any machine. resolve()
turns one into a full path, whatever folder the tool is run from. Full paths are kept as they are."""
import os

WORKSPACE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def resolve(path):
    return os.path.normpath(os.path.join(WORKSPACE, os.path.expanduser(path)))


def resolve_spec(spec):
    """The spec with its "source" and "out" as full paths (shorts_sound.settings does the song)."""
    return {**spec, **{k: resolve(spec[k]) for k in ('source', 'out') if spec.get(k)}}
