## StudyAI Version 2

StudyAI is a RAG-based study assistant that uses
a locally running language model.

### AI Models

- Embedding model: all-MiniLM-L6-v2
- Generation model: SmolLM2-360M-Instruct
- Vector database: ChromaDB

### Version 2 Improvements

- Local AI inference without an external LLM API key
- Offline generation after model files are downloaded
- Quick and Full Summary modes
- Performance profiling
- 61.2% reduction in summary generation time
  on a two-page test PDF
- HTTP Basic Authentication 