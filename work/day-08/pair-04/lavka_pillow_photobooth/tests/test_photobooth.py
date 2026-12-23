import tempfile
import unittest
from pathlib import Path
from PIL import Image
from photobooth import create_strip, make_variations, crop_to_frame

class PhotoBoothTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.source = Path(self.temp.name) / "source.jpg"
        Image.new("RGB", (800, 600), (120, 150, 180)).save(self.source)

    def tearDown(self):
        self.temp.cleanup()

    def test_three_variations_are_created(self):
        with Image.open(self.source) as image:
            self.assertEqual(len(make_variations(image)), 3)

    def test_crop_has_requested_size(self):
        with Image.open(self.source) as image:
            result = crop_to_frame(image, (300, 200))
            self.assertEqual(result.size, (300, 200))

    def test_strip_is_saved_and_has_three_frames(self):
        target = Path(self.temp.name) / "strip.jpg"
        create_strip(self.source, target, add_date=False)
        self.assertTrue(target.exists())
        with Image.open(target) as result:
            self.assertEqual(result.size, (600, 1457))

    def test_date_option_changes_footer(self):
        without_date = Path(self.temp.name) / "without_date.jpg"
        with_date = Path(self.temp.name) / "with_date.jpg"
        create_strip(self.source, without_date, add_date=False)
        create_strip(self.source, with_date, add_date=True)
        with Image.open(without_date) as first, Image.open(with_date) as second:
            self.assertNotEqual(first.crop((0, 1300, 600, 1457)).tobytes(),
                                second.crop((0, 1300, 600, 1457)).tobytes())

    def test_missing_source_raises_error(self):
        missing = Path(self.temp.name) / "missing.jpg"
        with self.assertRaises(FileNotFoundError):
            create_strip(missing, Path(self.temp.name) / "result.jpg")

if __name__ == "__main__":
    unittest.main()
