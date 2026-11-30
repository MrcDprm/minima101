English | [Türkçe](README.tr.md)

# Neuron 101

An open-source site that teaches artificial intelligence from the ground up with step-by-step animations. It follows a single path from mathematics through search, machine learning, neural networks, image processing, convolutional networks, transformers and generative models. Every topic is one page: you watch the mechanism step by step, the code of that step runs beside it, then you try it yourself. Turkish is the main language, English is included.

The project is in development. The finished units are live at [neuron101.miracdeprem.com](https://neuron101.miracdeprem.com) and new topics appear as they are written.

## Features

- 130 topics in 13 units, one path in learning order
- A step animation for every topic that you can play, pause, rewind and jump through
- Scenes drawn like an atlas plate: the loss curve is a valley cross-section, classes are map symbols, the decision line is a border
- Code below the scene that lights up with each step: written from scratch in NumPy and written with scikit-learn, OpenCV or PyTorch
- A Python notebook for every topic that opens in Colab; the numbers on the site match the notebook
- Topics such as gradient descent, k-means, A* and genetic algorithms compute their own steps, so you can change the input and watch again
- A worked exam question, a short quiz with explanations and the book chapters where the topic appears
- Works without JavaScript too: every step is also built as text and a static drawing
- Keyboard controls, screen reader support and reduced motion support

## Screenshots

Screenshots are added when the first unit is done.

## Tech Stack

- Astro for static pages
- React and TypeScript for the interactive parts
- A step engine shared with Root 101 and an atlas drawing layer written for this project
- KaTeX for formulas, Shiki for code highlighting
- Zod for content validation, Pagefind for search
- Vitest and Playwright for tests, Python for the notebook comparison
- Vercel for hosting

## Installation

Installation steps are added once the site skeleton is set up.

## What I Learned

This section is written as the project moves forward.

## License

The code and notebooks are released under the [MIT License](LICENSE). The lesson content, texts and drawings, is released under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
