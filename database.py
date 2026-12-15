
import sqlite3

# Step 1: Create the database table
connection = sqlite3.connect("chat_history.db")
cursor = connection.cursor()

cursor.execute("""
CREATE TABLE IF NOT EXISTS chat_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question TEXT,
    answer TEXT
)
""")

connection.commit()
connection.close()

print("Database created successfully!")


# Step 2: Save a chat
def save_chat(question, answer):
    connection = sqlite3.connect("chat_history.db")
    cursor = connection.cursor()

    cursor.execute(
        "INSERT INTO chat_history (question, answer) VALUES (?, ?)",
        (question, answer)
    )

    connection.commit()
    connection.close()


# Step 3: Retrieve chat history
def get_chats():
    connection = sqlite3.connect("chat_history.db")
    cursor = connection.cursor()

    cursor.execute("SELECT * FROM chat_history")
    chats = cursor.fetchall()

    connection.close()
    return chats


# Step 4: Test the functions
if __name__ == "__main__":
    

    saved_chats = get_chats()

    print("\nSaved Chat History:")
    for chat in saved_chats:
        print(chat)
