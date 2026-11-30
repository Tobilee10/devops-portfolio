
variable "vpc_cidr" {
  description = "The CIDR block for the VPC"
  type        = string
}


variable "public_subnet_cidr" {
  description = "The CIDR block for the public subnet"
  type        = string
}   

variable "private_db_subnetA_cidr" {
  description = "The CIDR block for the private database subnetA"
  type        = string 
}

variable "private_db_subnetB_cidr" {
  description = "The CIDR block for the private database subnetB"
  type        = string 
}

variable "availability_zones" {
  description = "The availability zones for the subnets"
  type        = list(string)
}

variable "security_group_names" {
  description = "The name of the security group"
  type        = map(string)
  default     = {
    web = "eb-web-sg"
    db  = "eb-db-sg"
  }
}



