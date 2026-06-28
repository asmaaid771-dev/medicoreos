import tkinter as tk

root = tk.Tk()
root.title("Ordonnance Médicale")
root.geometry("600x400")

titre = tk.Label(root, text="ORDONNANCE MÉDICALE", font=("Arial", 16, "bold"))
titre.pack(pady=10)

contenu = tk.Text(root)
contenu.pack(fill="both", expand=True)

contenu.insert("1.0",
"""Patient : Wissal Qamari
Médecin : Asmaa Idsaid

Prescription :
- Paracétamol 500mg
- 1 comprimé matin et soir
- Durée : 5 jours
""")

def imprimer():
    print("Ordonnance envoyée à l'impression")

btn = tk.Button(root, text="Imprimer", command=imprimer)
btn.pack(pady=10)

root.mainloop()