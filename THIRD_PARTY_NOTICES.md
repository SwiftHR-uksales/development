# SwiftHR OCR and document assets

SwiftHR uses the installed, lockfile-pinned Tesseract.js 7.0.0 and Tesseract.js-core 7.0.0 distributions for on-device OCR. Their license files are copied beside the generated same-origin browser assets under `/ocr/` by postinstall. PDF.js is pinned by the lockfile and its matching browser worker is copied by the same script.

English recognition model: [tesseract-ocr/tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast), Apache-2.0, commit `923915d4ced2a7235221788285785a29c4a42d4a`. The uncompressed `eng.traineddata` SHA-256 is `7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2`. Postinstall verifies these bytes before generating the compressed public asset. No invoice is sent to the model download host.

Generated runtime assets are not hand-edited or stored in Git. The package lockfile, preparation script and this notice establish their source and reproducibility.
