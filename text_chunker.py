
def split_text(text, chunk_size=500, overlap=50):

    chunks = []

    start = 0

    while start < len(text):

        end = start + chunk_size

        chunk = text[start:end]  #   here it is used for slicing the character start:end

        chunks.append(chunk)

        start = end - overlap

    return chunks
 