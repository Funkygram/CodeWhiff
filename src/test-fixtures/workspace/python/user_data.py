class UserData:
    def __init__(self, name, email, age, address, phone):
        self.name = name
        self.email = email
        self.age = age
        self.address = address
        self.phone = phone

    def get_name(self): return self.name
    def set_name(self, v): self.name = v
    def get_email(self): return self.email
    def set_email(self, v): self.email = v
    def get_age(self): return self.age
    def set_age(self, v): self.age = v
    def get_address(self): return self.address
    def set_address(self, v): self.address = v
    def get_phone(self): return self.phone
    def set_phone(self): self.phone = self.phone
