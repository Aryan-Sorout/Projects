import io, json, os, unittest
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject
from app import app, rank

client = TestClient(app)


def sample():
    writer = PdfWriter()
    writer.add_blank_page(width=500, height=500)
    page = writer.add_blank_page(width=500, height=500)
    font = DictionaryObject(
        {
            NameObject("/Type"): NameObject("/Font"),
            NameObject("/Subtype"): NameObject("/Type1"),
            NameObject("/BaseFont"): NameObject("/Helvetica"),
        }
    )
    page[NameObject("/Resources")] = DictionaryObject(
        {NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})}
    )
    stream = DecodedStreamObject()
    stream.set_data(b"BT /F1 12 Tf 30 300 Td (Revenue increased by ten percent.) Tj ET")
    page[NameObject("/Contents")] = stream
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


@patch.dict(os.environ, {"OLLAMA_MODEL": ""})
class Suite(unittest.TestCase):
    def test_page(self):
        response = client.post(
            "/ask",
            files={"file": ("report.pdf", sample())},
            data={"question": "What happened to revenue?"},
        )
        self.assertEqual(response.json()["evidence"][0]["page"], 2)

    def test_no_evidence(self):
        self.assertEqual(rank("unrelated", [(1, "a completely different topic")]), [])

    def test_invalid_file(self):
        self.assertEqual(
            client.post(
                "/ask", files={"file": ("test.pdf", b"bad")}, data={"question": "hello"}
            ).status_code,
            400,
        )

    def test_skill_boundaries(self):
        data = client.post(
            "/match",
            data={
                "resume": "Built JavaScript dashboards using SQL",
                "job": "Java SQL Python",
            },
        ).json()
        self.assertEqual(data["present"], ["SQL"])
        self.assertEqual(data["missing"], ["Java", "Python"])

    def test_interview(self):
        data = client.post(
            "/coach", data={"question": "Result?", "answer": "I built a dashboard."}
        ).json()
        self.assertTrue(data["checks"]["Action"])
        self.assertFalse(data["checks"]["Measurement"])

    def test_curves(self):
        for name in ["churn", "fraud"]:
            d = json.loads(Path("data/" + name + ".json").read_text())
            for m in d["models"]:
                self.assertEqual(m["curve"][-1], [d["n"], d["positive"]])
                self.assertTrue(all(h <= n for n, h in m["curve"]))
                hits = [h for _, h in m["curve"]]
                self.assertEqual(hits, sorted(hits))

    def test_reports(self):
        for name in ["jobs", "blink", "ipl", "retail", "risk"]:
            self.assertTrue(client.get("/data/" + name + ".json").json())
