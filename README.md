# Tissuvora

[Open Tissuvora](https://oral-vercel.vercel.app/) · [Try the research workspace](https://oral-vercel.vercel.app/#research-workspace) · [Image credits](https://oral-vercel.vercel.app/sources.html)

Tissuvora runs an experimental oral histology classifier in the browser. Choose a microscope image and compare six tissue classes, ranked from highest to lowest model score. Images are processed on the device.

> **Research use only.** The scores are uncalibrated. They cannot diagnose disease, estimate a person's cancer risk or rule out cancer. The model assigns scores even when the image shows something outside its six classes.

## Try an image

1. Choose a JPEG or PNG up to 20 MB and 30 megapixels, or select **Browse sample slides**. Use an individual tissue image. Whole-slide files are unsupported.
2. Select **Run research analysis**. The first run downloads approximately 45 MB of model weights. The page scrolls to **Class ranking** when the results are ready.
3. Compare the six percentages. **Combined non-cancer score** adds the scores for normal oral mucosa and benign pleomorphic adenoma before rounding. It is a subtotal, so it does not add another class.
4. Select **Download ranked results** to save the ranking, subtotal, original filename, model identifier, checksum and timing as JSON. Review the filename before sharing an export.

The gallery has 12 samples grouped by tissue type. Samples 1–6 show normal epithelium and oral squamous cell carcinoma from Alexandria. Samples 7–12 show two examples each of adenoid cystic carcinoma, mucoepidermoid carcinoma and oral melanoma. Source labels appear separately from predictions. The six article images were used to train the classifier, and the original feature extractor used Alexandria data. The gallery demonstrates the interface and cannot establish model accuracy on new cases.

## Run locally

With Python 3 installed, run these commands from a terminal.

```sh
git clone https://github.com/parthaggarwal023/tissuvora.git
cd tissuvora
python3 launch.py
```

The launcher opens the workspace on a local port. On macOS you can also double-click **Open Tissuvora.command**. Press Ctrl+C in the terminal to stop the server.

For a fixed port, run `python3 -m http.server 8874 --bind 127.0.0.1 --directory public` from the repository root and open [localhost](http://127.0.0.1:8874/). No package installation, API key or build step is required.

## How inference works

- [The browser app](public/app.js) resizes the image with Lanczos filtering, preserves its aspect ratio, pads it to 384 × 384 pixels with white and normalizes RGB values.
- [The model manifest](public/ranking.json) identifies `tissuvora-oral-six-v2` and lists six binary chunks. The browser verifies SHA-256 checksums for the individual files and the assembled model before loading it into ONNX Runtime Web.
- A frozen ResNet18 extracts 960 features from four residual stages. A linear classifier converts them into six scores. Softmax normalizes the scores to a total of 100% before rounding.
- The browser runs inference on the CPU through WebAssembly and creates the JSON export locally. The app fetches static assets and sends no selected image to an inference server.

## Training and performance

The six-class classifier was fitted on 3,704 images and figure panels. Each class received equal total training weight. The original pilot included 224 [SinaiU-OMP](https://doi.org/10.17632/y9cjhmf8rz.1) images and 130 panels from 60 open-access articles. Version 2 added 1,772 [Alexandria](https://doi.org/10.17632/7m9zkcx539.1) images, 1,188 [Rahman](https://doi.org/10.17632/ftmp4cvtmb.2) images and 390 [OCDC](https://doi.org/10.17632/9bsc36jyrt.1) tumour patches. The starting ResNet18 had also been fine-tuned with [NDB-UFES](https://doi.org/10.17632/bbmmm4wgr8.4) data.

In five-fold cross-validation the recorded label ranked first for **2,992 of 3,704 images (80.8%)**. Mean recall across the six classes was **64.0%**. OSCC and normal tissue accounted for about 96% of images.

| Recorded label | Ranked first | Images | Recall |
| --- | ---: | ---: | ---: |
| Oral squamous cell carcinoma (OSCC) | 1,793 | 2,310 | 77.6% |
| Adenoid cystic carcinoma (ACC) | 12 | 21 | 57.1% |
| Mucoepidermoid carcinoma (MEC) | 7 | 22 | 31.8% |
| Oral melanoma | 16 | 30 | 53.3% |
| Normal oral mucosa | 1,106 | 1,244 | 88.9% |
| Pleomorphic adenoma (benign) | 58 | 77 | 75.3% |

The model ranked a non-cancer class first for 425 of 2,310 OSCC images. Some labels were inferred from article captions without independent pathology review. Rare classes had few examples, patient identifiers were incomplete, and the feature extractor had seen some source data before cross-validation. Performance on independent patients remains unknown.

## Repository and deployment

Vercel serves [public/](public/) according to [vercel.json](vercel.json). Pushes to `main` trigger production deployment. The repository includes the browser runtime, trained weights, [gallery metadata](public/examples.json) and [image attribution](public/sources.html). Raw training datasets, feature caches and local account settings are excluded.
