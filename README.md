# Tissuvora

Browser-based oral histology research prototype using a fine-tuned ResNet18 model and ONNX Runtime Web.

## Run locally

```sh
python3 -m http.server 8766 --directory public
```

Open http://localhost:8766. No build step is required. Vercel serves the `public` directory using `vercel.json`.

## Research scope

Classifies individual oral histology images with an uncalibrated tumour-containing tissue score. This is an experimental research prototype, not a diagnostic service. It does not provide clinical probabilities, subtype classification, staging, or clinical reports. Full measured results and limitations are on `public/evaluation.html`.

Images are processed in the browser. The model runtime and weights are served as static assets. No uploaded image is sent to a backend by this implementation.

## Data attribution

The included demonstration image is from the Alexandria oral histology dataset, CC BY 4.0: https://doi.org/10.17632/7m9zkcx539.1 . See the evaluation page for further provenance and limitations.

## Deployment

Production website: https://oral-vercel.vercel.app

GitHub repository: https://github.com/parthaggarwal023/tissuvora

The Vercel project is connected to this repository. Pushes to `main` trigger production deployments; pull requests receive preview deployments.

Keep environment files and `.vercel` account configuration out of version control.

## Current deployed-model candidate

NDB-UFES additional-source fine-tuning, validation-selected epoch 2 (24 October 2026). Source: https://doi.org/10.17632/bbmmm4wgr8.4 (CC BY 4.0). 92 new training images, total 2,055; new-source validation/test groups kept separate. Model manifest records the checkpoint SHA256 and versioned chunks. See the evaluation page for measured results and trade-offs.
