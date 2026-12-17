"""Assemble the offline app from source and the private v1 data package."""
import argparse
import base64
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
ACTUAL_HTML = "听讲-老师声音模拟器.html"
V1_HTML_HASH = "bc0ebcf987fae7ced109565ac65fdec0ab7a23d98070e57f31992e4e65e7a7f9"
PACK = b'\n<script type="application/octet-stream" data-pack="'


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def js(name):
    return read(name).split("//# sourceMappingURL=")[0].strip()


def safe(script):
    return re.sub("</script", r"<\/script", script, flags=re.I)


def b64(data):
    return base64.b64encode(data).decode("ascii")


def license_data(original):
    titles = [("ZipVoice / sherpa-onnx", "Apache"), ("Vocos", "vocos"),
              ("ONNX Runtime Web", "onnxruntime"), ("pinyin-pro", "pinyin-pro"),
              ("CMU Pronouncing Dictionary", "cmu"), ("fflate", "fflate"),
              ("ONNX Runtime dependencies", "onnx-deps")]
    notices = [read("app/notice.txt")]
    notices.extend(name + "\n\n" + read(f"licenses/{file}.txt") for name, file in titles)
    data = "\n\n".join(notices).encode()
    if gzip.decompress(base64.b64decode(original)) == data:
        return original
    return b64(gzip.compress(data, 8, mtime=0))


def private_data(header):
    """Read only JSON values from the pinned v1 file, never execute it."""
    source = header.decode("utf-8")
    decoder = json.JSONDecoder()
    declarations = []
    for name in ("PROFILES", "PACKED_LENGTHS", "MOTIONS", "NOTICES",
                 "SAMPLE_AUDIO", "TEST_PAIRS", "TRACKS"):
        prefix = "const " + name + "="
        start = source.index(prefix) + len(prefix)
        value, end = decoder.raw_decode(source, start)
        literal = source[start:end]
        if name == "NOTICES":
            literal = json.dumps(license_data(value))
        declarations.append(prefix + literal + (";" if name in ("PROFILES", "PACKED_LENGTHS") else ";\n"))
    return "".join(declarations)


def render(settings):
    shell = read("app/shell.html")
    for token, path in [("STYLE", "screen.css"), ("ICONS", "icons.svg"), ("FAN", "fan.svg")]:
        shell = shell.replace("@@" + token + "@@", read("app/" + path))
    ort = js("vendor/ort.wasm.bundle.min.mjs")
    before, marker, _ = ort.partition("export{gs as InferenceSession")
    if not marker:
        raise ValueError("ONNX Runtime bundle changed. Check the worker adapter.")
    runtime = "const ort=(()=>{" + before.replace("import.meta.url", "self.location.href") + ";return Hu})();"
    common = ";\n".join(js(p) for p in ("vendor/fflate.js", "app/decode.js", "app/sound.js")) + ";\n"
    worker = common + runtime + ";\n" + js("app/worker.js")
    words = b64((ROOT / "data/english.gz").read_bytes())
    ph = "const PH=" + read("data/ph.json") + ";const EN_WORDS='" + words + "';\n"
    main = common + js("vendor/pinyin-pro.js") + ";\n" + ph + read("app/frontend.js")
    for file in ("engine", "stage", "movie", "view"):
        main += ";\n" + js("app/" + file + ".js")
    shell += '<script id="kernel" type="application/x-lecture-worker">' + safe(worker) + '</script>\n'
    return (shell + "<script >" + settings + safe(main) + "</script>\n").encode()


def assemble(src, dst):
    # The first 16 MiB contain all JSON values and the start of the binary blocks.
    head = src.read(16 * 1024 * 1024)
    digest = hashlib.sha256(head)
    header, marker, rest = head.partition(PACK)
    if not marker:
        raise ValueError("找不到 v1 模型数据，请使用原始离线包。")
    dst.write(render(private_data(header)))
    dst.write(marker)
    dst.write(rest)
    for block in iter(lambda: src.read(2 * 1024 * 1024), b""):
        digest.update(block)
        dst.write(block)
    if digest.hexdigest() != V1_HTML_HASH:
        raise ValueError("输入的 HTML 校验失败，请重新下载 v1.0.0 原始离线包。")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path, nargs="?", default=Path("Tingjiang-Mac-v1.0.0.zip"))
    parser.add_argument("-o", "--output", type=Path, default=Path("dist") / ACTUAL_HTML)
    args = parser.parse_args()
    if args.output.resolve() == args.package.resolve():
        parser.error("输入与输出路径必须不同。")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    tmp = tempfile.NamedTemporaryFile(dir=args.output.parent, delete=False)
    try:
        with tmp:
            if args.package.suffix.lower() == ".zip":
                with ZipFile(args.package) as package:
                    member, = [n for n in package.namelist() if n.endswith("/" + ACTUAL_HTML)]
                    with package.open(member) as src:
                        assemble(src, tmp)
            else:
                with args.package.open("rb") as src:
                    assemble(src, tmp)
        os.replace(tmp.name, args.output)
    finally:
        Path(tmp.name).unlink(missing_ok=True)
    print(args.output)


if __name__ == "__main__":
    main()
